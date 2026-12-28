import Web3 from 'web3'

import { graph } from '@/services'
import { download } from '@/store/snark'
import { networkConfigFor, poolAddress } from '@/networkConfig'
import InstanceABI from '@/abis/Instance.abi.json'
import {
  CONTRACT_INSTANCES,
  EVENTS_CACHE_CHAINS,
  LAST_EVENTS_STORE,
  eventsType,
  eventsCacheFile,
  eventsCacheName
} from '@/constants'
import { retry, formatEvents, splitBlockRange, fetchLogsInRanges, capitalizeFirstLetter } from '@/utils'

// Block span of each backward step of getStatisticsRpc on RPCs without logsBlockRange.
const STATISTICS_STEP = 4950

class EventService {
  constructor({ netId, amount, currency, type, factoryMethods }) {
    this.idb = window.$nuxt.$indexedDB(netId)

    const { nativeCurrency } = networkConfigFor(netId)

    this.netId = netId
    this.amount = amount
    this.currency = currency
    this.type = type
    this.instanceName = eventsCacheName({ type, currency, amount })
    this.graphMethod = `getAll${capitalizeFirstLetter(type)}s`

    this.factoryMethods = factoryMethods
    this.contract = factoryMethods.getContract(poolAddress({ netId, currency, amount }))

    this.isNative = nativeCurrency === this.currency
    this.hasCache = this.isNative && EVENTS_CACHE_CHAINS.includes(Number(this.netId))
  }

  async getEvents() {
    let cachedEvents = await this.getEventsFromDB()

    if (!cachedEvents && this.hasCache) {
      cachedEvents = await this.getEventsFromCache()
    }
    return cachedEvents
  }
  async updateEvents(cachedEvents) {
    const { deployedBlock } = networkConfigFor(this.netId)

    const savedEvents = cachedEvents || (await this.getEvents())

    let fromBlock = deployedBlock
    if (savedEvents) {
      fromBlock = savedEvents.lastBlock + 1
    }

    const newEvents = await this.getEventsFromBlock({ fromBlock })

    const allEvents = [].concat(savedEvents?.events || [], newEvents?.events || []).sort((a, b) => {
      if (a.leafIndex && b.leafIndex) {
        return a.leafIndex - b.leafIndex
      }
      return a.blockNumber - b.blockNumber
    })

    const lastBlock = allEvents[allEvents.length - 1].blockNumber

    this.saveEvents({ events: allEvents, lastBlock })

    return {
      events: allEvents,
      lastBlock
    }
  }
  async findEvent({ eventName, eventToFind }) {
    let event = await this.idb.getFromIndex({
      storeName: this.instanceName,
      indexName: eventName,
      key: eventToFind
    })

    if (event) {
      return event
    }

    const savedEvents = await this.getEvents()
    if (savedEvents) {
      event = savedEvents.events.find((event) => event[eventName] === eventToFind)
      if (event) {
        return event
      }
    }

    const freshEvents = await this.updateEvents()
    event = freshEvents && freshEvents?.events.find((event) => event[eventName] === eventToFind)

    return event
  }

  async getEventsFromCache() {
    try {
      if (!CONTRACT_INSTANCES.includes(String(this.amount))) {
        console.error(`Amount doesn't includes in contract instances`)
        return
      }

      const module = await download({
        contentType: 'string',
        name: `events/${eventsCacheFile(this)}.zip`
      })

      if (module) {
        const events = JSON.parse(module)

        return {
          events,
          // the withdrawals files are newest first
          lastBlock: events.reduce((last, { blockNumber }) => Math.max(last, blockNumber), 0)
        }
      }
    } catch (err) {
      return undefined
    }
  }

  async getEventsFromDB() {
    try {
      const savedEvents = await this.idb.getAll({ storeName: this.instanceName })

      if (!savedEvents || !savedEvents.length) {
        return undefined
      }

      const event = await this.idb.getFromIndex({
        storeName: LAST_EVENTS_STORE,
        indexName: 'name',
        key: this.instanceName
      })

      return {
        events: savedEvents,
        lastBlock: event.blockNumber
      }
    } catch (err) {
      return undefined
    }
  }

  // Called on a deposit service: the latest deposits of the pool, at least eventsCount of them when
  // the pool has that many, fewer when an RPC request fails.
  async getStatisticsRpc({ eventsCount }) {
    const savedEvents = await this.getEvents()

    if (savedEvents) {
      const { events } = await this.updateEvents(savedEvents)
      return events
    }

    const { deployedBlock } = networkConfigFor(this.netId)
    const ranges = splitBlockRange({
      fromBlock: deployedBlock,
      toBlock: await this.factoryMethods.getBlockNumber(),
      maxRange: this.factoryMethods.logsBlockRange || STATISTICS_STEP
    }).reverse()

    let events = []
    try {
      for (const range of ranges) {
        events = events.concat(await retry(() => this.fetchEventsInRange(range)))
        if (eventsCount <= events.length) {
          break
        }
      }
    } catch (err) {
      console.error(`getStatisticsRpc has error: ${err.message}`)
    }
    return events
  }

  async getEventsFromGraph({ fromBlock, methodName }) {
    try {
      const { events, lastSyncBlock } = await graph[methodName]({
        fromBlock,
        netId: this.netId,
        amount: this.amount,
        currency: this.currency
      })
      return {
        events,
        lastBlock: Number(lastSyncBlock) || 0
      }
    } catch (err) {
      return { events: [], lastBlock: 0 }
    }
  }

  async fetchEventsInRange({ fromBlock, toBlock }) {
    const events = await this.contract.getPastEvents(capitalizeFirstLetter(this.type), { fromBlock, toBlock })
    return formatEvents(events, this.type)
  }

  async getEventsFromRpc({ fromBlock }) {
    try {
      return await fetchLogsInRanges({
        fromBlock,
        toBlock: await this.factoryMethods.getBlockNumber(),
        maxRange: this.factoryMethods.logsBlockRange,
        fetchRange: (range) => this.fetchEventsInRange(range)
      })
    } catch (err) {
      return []
    }
  }

  async getEventsFromBlock({ fromBlock }) {
    const graphEvents = await this.getEventsFromGraph({ fromBlock, methodName: this.graphMethod })
    const lastSyncBlock = Math.max(fromBlock, graphEvents.lastBlock)
    const rpcEvents = await this.getEventsFromRpc({ fromBlock: lastSyncBlock })

    const allEvents = graphEvents.events.concat(rpcEvents)
    if (allEvents.length) {
      return {
        events: allEvents,
        lastBlock: allEvents[allEvents.length - 1].blockNumber
      }
    }
    return undefined
  }

  async saveEvents({ events, lastBlock }) {
    try {
      if (!events || !events.length || this.idb.isBlocked) {
        return
      }

      await this.idb.createMultipleTransactions({
        data: events,
        storeName: this.instanceName
      })

      await this.idb.putItem({
        data: {
          blockNumber: lastBlock,
          name: this.instanceName
        },
        storeName: LAST_EVENTS_STORE
      })
    } catch (err) {
      console.error('saveEvents has error:', err.message)
    }
  }
}

class EventsFactory {
  instances = new Map()

  constructor({ url, logsBlockRange }) {
    this.provider = new Web3(url).eth
    this.logsBlockRange = logsBlockRange
  }

  getBlockNumber = () => {
    return this.provider.getBlockNumber()
  }

  getContract = (address) => {
    return new this.provider.Contract(InstanceABI, address)
  }

  getService = (payload) => {
    const key = eventsCacheName(payload)
    if (this.instances.has(key)) {
      return this.instances.get(key)
    }

    const instance = new EventService({
      ...payload,
      factoryMethods: {
        getContract: this.getContract,
        getBlockNumber: this.getBlockNumber,
        logsBlockRange: this.logsBlockRange
      }
    })
    this.instances.set(key, instance)
    return instance
  }

  // Returns the deposit and withdrawal event services of one pool.
  getPool = ({ netId, currency, amount }) => {
    return {
      deposits: this.getService({ netId, amount, currency, type: eventsType.DEPOSIT }),
      withdrawals: this.getService({ netId, amount, currency, type: eventsType.WITHDRAWAL })
    }
  }

  // Updates the events of both services of every pool, all at once.
  updatePools = (pools) => {
    return Promise.all(
      pools.flatMap((pool) => [pool.deposits.updateEvents(), pool.withdrawals.updateEvents()])
    )
  }
}

export { EventsFactory }
