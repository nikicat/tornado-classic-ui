import { graph } from '@/services'
import { networkConfigFor } from '@/networkConfig'
import { fetchLogsInRanges } from '@/utils'

function createMutation({ commit, rootState }, { type, payload }) {
  const { netId } = rootState.metamask

  commit(type, { ...payload, netId })
}

function clearState({ dispatch }, { key }) {
  dispatch('createMutation', {
    type: 'CLEAR_STATE',
    payload: { key }
  })
}

async function getEventsFromBlockPart({ echoContract, address, currentBlockNumber, netId }) {
  try {
    const { events: graphEvents, lastSyncBlock } = await graph.getNoteAccounts({ address, netId })

    if (graphEvents.length) {
      return graphEvents
    }

    const { constants, logsBlockRange } = networkConfigFor(netId)

    const events = await fetchLogsInRanges({
      fromBlock: lastSyncBlock || constants.NOTE_ACCOUNT_BLOCK,
      toBlock: currentBlockNumber,
      maxRange: logsBlockRange,
      fetchRange: (range) => echoContract.getEvents({ ...range, address })
    })

    return events.map((event) => ({
      address: event.returnValues.who,
      encryptedAccount: event.returnValues.data
    }))
  } catch (err) {
    console.log(`getEventsFromBlock has error: ${err.message}`)
    return false
  }
}

export { clearState, createMutation, getEventsFromBlockPart }
