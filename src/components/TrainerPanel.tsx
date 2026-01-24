import { useEffect, useMemo, useState } from 'react'
import { AppState, Label } from '../types'
import { getDetailedStats, startCollect, stopCollect, train, isModelReady, saveModel, loadModel, setLabels, startSequenceCollect, stopSequenceCollect, trainSequence, exportDataset, importDataset, clearLabel, saveSequenceModel, loadSequenceModel, isSequenceModelReady } from '../utils/ml'
import { loadTF } from '../utils/tfLoader'

type Props = {
  open: boolean
  onClose: () => void
  state: AppState
  setState: (updater: (s: AppState) => AppState) => void
}

export default function TrainerPanel({ open, onClose, state, setState }: Props) {
  const labels: Label[] = useMemo(
    () =>
      state.settings.recognitionMode === 'signs'
        ? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']
        : ['Thumbs Up', 'Thumbs Down', 'Peace', 'OK', 'Open Palm', 'Fist', 'Pointing', 'Rock'],
    [state.settings.recognitionMode],
  )
  const [activeLabel, setActiveLabel] = useState<Label | null>(null)
  const [collecting, setCollecting] = useState<{ type: 'frame' | 'seq' | null; label: string | null }>({ type: null, label: null })
  useEffect(() => {
    setLabels(labels as string[])
    const stats = getDetailedStats()
    setState(s => ({ ...s, datasetStats: stats }))
  }, [labels])
  useEffect(() => {
    if (!open) return
    const id = setInterval(() => {
      const stats = getDetailedStats()
      setState(s => ({ ...s, datasetStats: stats }))
    }, 500)
    return () => clearInterval(id)
  }, [open])
  async function onStartCollect() {
    if (!activeLabel) return
    startCollect(activeLabel)
    setState(s => ({ ...s, trainingStatus: `Collecting ${activeLabel}` }))
    setCollecting({ type: 'frame', label: String(activeLabel) })
  }
  function onStopCollect() {
    stopCollect()
    const stats = getDetailedStats()
    setState(s => ({ ...s, datasetStats: stats, trainingStatus: null }))
    setCollecting({ type: null, label: null })
  }
  async function onStartSeqCollect() {
    if (!activeLabel) return
    startSequenceCollect(activeLabel, state.settings.seqWindow || 16)
    setState(s => ({ ...s, trainingStatus: `Collecting sequence ${activeLabel}` }))
    setCollecting({ type: 'seq', label: String(activeLabel) })
  }
  function onStopSeqCollect() {
    stopSequenceCollect()
    const stats = getDetailedStats()
    setState(s => ({ ...s, datasetStats: stats, trainingStatus: null }))
    setCollecting({ type: null, label: null })
  }
  async function onTrain() {
    setState(s => ({ ...s, trainingStatus: 'Training…' }))
    await loadTF()
    const res = await train()
    const stats = getDetailedStats()
    setState(s => ({ ...s, datasetStats: stats, trainingStatus: res.message || null, modelReady: isModelReady() }))
  }
  async function onTrainSeq() {
    setState(s => ({ ...s, trainingStatus: 'Training sequences…' }))
    await loadTF()
    const res = await trainSequence()
    const stats = getDetailedStats()
    setState(s => ({ ...s, datasetStats: stats, trainingStatus: res.message || null }))
  }
  function onClear() {
    stopCollect()
    const stats = labels.reduce((acc, l) => ({ ...acc, [l]: { frame: 0, seq: 0 } }), {} as Record<string, { frame: number; seq: number }>)
    setState(s => ({ ...s, datasetStats: stats, trainingStatus: null }))
  }
  async function onSave() {
    const ok = await saveModel()
    setState(s => ({ ...s, trainingStatus: ok ? 'Model saved' : 'No model to save' }))
  }
  async function onLoad() {
    const ok = await loadModel()
    setState(s => ({ ...s, trainingStatus: ok ? 'Model loaded' : 'No saved model', modelReady: isModelReady() }))
  }
  async function onSaveSeq() {
    const ok = await saveSequenceModel()
    setState(s => ({ ...s, trainingStatus: ok ? 'Sequence model saved' : 'No sequence model to save' }))
  }
  async function onLoadSeq() {
    const ok = await loadSequenceModel()
    setState(s => ({ ...s, trainingStatus: ok ? 'Sequence model loaded' : 'No saved sequence model', modelReady: isSequenceModelReady() || s.modelReady }))
  }
  return (
    <div
      aria-hidden={!open}
      aria-label="Trainer"
      className={`fixed left-0 top-0 h-full w-full bg-black/60 z-50 ${open ? '' : 'hidden'}`}
    >
      <div className="absolute right-0 top-0 h-full w-96 bg-neutral-800 shadow-xl overflow-y-auto">
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Trainer</h2>
            <button className="px-3 py-1 rounded bg-neutral-700" onClick={onClose} aria-label="Close trainer">Close</button>
          </div>
          <div className="space-y-2">
            <div className="text-sm">Model {state.modelReady ? 'Ready' : 'Not trained'}</div>
            <div className="text-sm">{state.trainingStatus || ''}</div>
            {collecting.type && collecting.label && (
              <div className="text-sm text-green-400">Collecting {collecting.type === 'seq' ? 'sequence' : 'frames'} for {collecting.label}</div>
            )}
          </div>
          <label className="block">Select label
            <select
              value={activeLabel || ''}
              onChange={e => setActiveLabel(e.target.value as Label)}
              className="w-full bg-neutral-700 p-2 rounded"
            >
              <option value="" disabled>Select</option>
              {labels.map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-2">
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onStartCollect} aria-label="Start collect">Start Collect</button>
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onStopCollect} aria-label="Stop collect">Stop</button>
          </div>
          <div className="flex items-center gap-2">
            <button className="px-3 py-2 rounded bg-green-700" onClick={onTrain} aria-label="Train model">Train</button>
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onClear} aria-label="Clear dataset">Clear</button>
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onSave} aria-label="Save model">Save</button>
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onLoad} aria-label="Load model">Load</button>
          </div>
          <div className="flex items-center gap-2">
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onStartSeqCollect} aria-label="Start sequence collect">Start Seq Collect</button>
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onStopSeqCollect} aria-label="Stop sequence collect">Stop Seq</button>
            <button className="px-3 py-2 rounded bg-green-700" onClick={onTrainSeq} aria-label="Train sequence model">Train Sequence</button>
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onSaveSeq} aria-label="Save sequence model">Save Seq</button>
            <button className="px-3 py-2 rounded bg-neutral-800" onClick={onLoadSeq} aria-label="Load sequence model">Load Seq</button>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-3 py-2 rounded bg-neutral-800"
              onClick={() => {
                const data = exportDataset()
                const blob = new Blob([data], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'hand-translate-dataset.json'
                a.click()
                URL.revokeObjectURL(url)
              }}
              aria-label="Export dataset"
            >
              Export Dataset
            </button>
            <label className="px-3 py-2 rounded bg-neutral-800 cursor-pointer" aria-label="Import dataset">
              Import Dataset
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={async e => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const text = await file.text()
                  const ok = importDataset(text)
                  const stats = getDetailedStats()
                  setState(s => ({ ...s, datasetStats: stats, trainingStatus: ok ? 'Dataset imported' : 'Import failed' }))
                }}
              />
            </label>
          </div>
          <div>
            <h3 className="text-lg font-semibold">Samples</h3>
            <ul className="space-y-2 max-h-[45vh] overflow-auto" aria-label="Samples per label">
              {labels.map(l => (
                <li key={l} className="p-2 rounded bg-neutral-800">
                  <div className="flex items-center justify-between">
                    <span>{l}</span>
                    <span className="text-xs text-neutral-400">
                      {state.datasetStats?.[l]?.frame ?? 0}F • {state.datasetStats?.[l]?.seq ?? 0}S
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    <div className="h-2 bg-neutral-700 rounded">
                      <div
                        className="h-2 bg-blue-600 rounded"
                        style={{ width: `${Math.min(100, ((state.datasetStats?.[l]?.frame ?? 0) / 100) * 100)}%` }}
                        aria-label="Frame progress"
                      />
                    </div>
                    <div className="h-2 bg-neutral-700 rounded">
                      <div
                        className="h-2 bg-green-600 rounded"
                        style={{ width: `${Math.min(100, ((state.datasetStats?.[l]?.seq ?? 0) / 50) * 100)}%` }}
                        aria-label="Sequence progress"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        className="mt-2 px-2 py-1 text-xs rounded bg-neutral-700"
                        onClick={() => {
                          clearLabel(l)
                          const stats = getDetailedStats()
                          setState(s => ({ ...s, datasetStats: stats }))
                        }}
                        aria-label={`Clear ${l} samples`}
                      >
                        Clear {l}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
