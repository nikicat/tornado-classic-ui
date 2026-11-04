import 'dotenv/config'

import fs from 'fs'
import { uniqBy } from 'lodash'

import { networkConfigFor } from '../networkConfig'
import ABI from '../abis/Instance.abi.json'
import { EVENTS_CACHE_CHAINS, eventsCacheFile } from '../constants/eventsCache'
import { chainFromArgv, loadCachedEvents, getPastEvents } from './helpers'

const EVENTS_PATH = './static/events/'
const EVENTS = ['Deposit', 'Withdrawal']

async function main(type, netId) {
  const { tokens, nativeCurrency, deployedBlock } = networkConfigFor(netId)
  const CONTRACTS = tokens[nativeCurrency].instanceAddress

  for (const [instance, _contract] of Object.entries(CONTRACTS)) {
    const fileName = eventsCacheFile({ type, currency: nativeCurrency, amount: instance })
    const cachedEvents = await loadCachedEvents({
      name: fileName,
      directory: EVENTS_PATH,
      deployedBlock
    })

    console.log('cachedEvents count - ', cachedEvents.events.length)
    console.log('lastBlock - ', cachedEvents.lastBlock)

    let events = await getPastEvents({
      type,
      netId,
      contractAttrs: [ABI, _contract],
      fromBlock: cachedEvents.lastBlock + 1
    })

    if (type === 'Deposit') {
      events = events.map(({ blockNumber, transactionHash, returnValues }) => {
        const { commitment, leafIndex, timestamp } = returnValues
        return {
          timestamp,
          commitment,
          blockNumber,
          transactionHash,
          leafIndex: Number(leafIndex)
        }
      })
    }

    if (type === 'Withdrawal') {
      events = events.map(({ blockNumber, transactionHash, returnValues }) => {
        const { nullifierHash, to, fee } = returnValues
        return {
          to,
          fee,
          blockNumber,
          nullifierHash,
          transactionHash
        }
      })
    }

    let freshEvents = cachedEvents.events.concat(events)

    if (type === 'Withdrawal') {
      freshEvents = uniqBy(freshEvents, 'nullifierHash').sort((a, b) => b.blockNumber - a.blockNumber)
    } else {
      freshEvents = freshEvents.filter((e, index) => Number(e.leafIndex) === index)
    }

    const eventsJson = JSON.stringify(freshEvents, null, 2) + '\n'
    fs.writeFileSync(`${EVENTS_PATH}${fileName}`, eventsJson)
  }
}

async function start() {
  const chain = chainFromArgv(EVENTS_CACHE_CHAINS)

  for await (const event of EVENTS) {
    await main(event, chain)
  }
}

start()
