'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { TransferPlan } from '@/core/transfer/transfer-plan'
import type { TransferReport } from '@/core/transfer/transfer-report'
import type { TransferStage } from '@/core/transfer/transfer-runner'
import { TransferRunner } from '@/core/transfer/transfer-runner'
import { apiClient } from './api-client'

export interface TransferProgress {
  stage: TransferStage
  completedUnits: number
  totalUnits: number
  stageCompleted: number
  stageTotal: number
  waitingSeconds: number | null
}

export function useTransfer() {
  const [progress, setProgress] = useState<TransferProgress | null>(null)
  const [running, setRunning] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  useEffect(() => {
    if (!running) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [running])

  const start = useCallback(async (plan: TransferPlan): Promise<TransferReport> => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setRunning(true)
    setProgress({
      stage: 'preparing',
      completedUnits: 0,
      totalUnits: plan.totalUnits,
      stageCompleted: 0,
      stageTotal: 0,
      waitingSeconds: null,
    })

    const runner = new TransferRunner({
      executor: apiClient,
      signal: controller.signal,
      onEvent: (event) => {
        if (controller.signal.aborted) return
        if (event.type === 'progress') {
          setProgress({
            stage: event.stage,
            completedUnits: event.completedUnits,
            totalUnits: event.totalUnits,
            stageCompleted: event.stageCompleted,
            stageTotal: event.stageTotal,
            waitingSeconds: null,
          })
        } else if (event.type === 'waiting') {
          setProgress((current) =>
            current ? { ...current, waitingSeconds: event.seconds } : current,
          )
        }
      },
    })

    try {
      return await runner.run(plan)
    } finally {
      setRunning(false)
    }
  }, [])

  const cancel = useCallback(() => controllerRef.current?.abort(), [])

  return { progress, running, start, cancel }
}
