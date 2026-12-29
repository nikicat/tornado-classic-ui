import fs from 'fs'
import Jszip from 'jszip'
import Web3 from 'web3'
import { defaultRpc, getEventsRpc, networkConfigFor } from '../../networkConfig'
import { fetchLogsInRanges, spanForParts } from '../../utils/blockRange'

const jszip = new Jszip()

export async function download({ name, directory, contentType }) {
  const path = `${directory}${name}.zip`.toLowerCase()

  const data = fs.readFileSync(path)
  const zip = await jszip.loadAsync(data)

  const file = zip.file(
    path
      .replace(directory, '')
      .slice(0, -4)
      .toLowerCase()
  )

  const content = await file.async(contentType)

  return content
}

export async function loadCachedEvents({ name, directory, deployedBlock }) {
  try {
    const module = await download({ contentType: 'string', directory, name })

    if (module) {
      const events = JSON.parse(module)

      const [lastEvent] = JSON.parse(module).sort(
        (a, b) => (b.block || b.blockNumber) - (a.block || a.blockNumber)
      )
      const lastBlock = lastEvent.block || lastEvent.blockNumber

      return {
        events,
        lastBlock
      }
    }
  } catch (err) {
    console.error(`Method loadCachedEvents has error: ${err.message}`)
    return {
      events: [],
      lastBlock: deployedBlock
    }
  }
}

export async function getPastEvents({ type, fromBlock, netId, contractAttrs }) {
  const config = networkConfigFor(netId)
  const { url, logsBlockRange } = getEventsRpc(config, defaultRpc(config).url)

  const provider = new Web3.providers.HttpProvider(url)
  const web3 = new Web3(provider)
  const contract = new web3.eth.Contract(...contractAttrs)

  const range = { fromBlock, toBlock: await web3.eth.getBlockNumber() }

  console.log(`Fetching ${type}, chainId - ${netId}`)
  return fetchLogsInRanges({
    ...range,
    maxRange: logsBlockRange || spanForParts(range, 20),
    fetchRange: async (part) => {
      console.log(`fromBlock - ${part.fromBlock}`)
      console.log(`toBlock - ${part.toBlock}`)

      const eventsChunk = await contract.getPastEvents(type, part)

      console.log('downloaded events count - ', eventsChunk.length)
      console.log('____________________________________________')
      return eventsChunk
    }
  })
}
