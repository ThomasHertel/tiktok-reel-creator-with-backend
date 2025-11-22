import type { TikTokReelConfig } from '@/types'

export interface BackendRenderRequest {
  imagePath: string
  audioPath: string
  outputFileName?: string
  fps?: number
  duration?: number
  resolution?: string
}

export interface BackendRenderResponse {
  status: 'ok'
  outputPath: string
  publicUrl: string
  duration: number | null
  resolution: string
  fps: number
}

const API_BASE = import.meta.env.VITE_BACKEND_URL || ''

export async function renderViaBackend(
  payload: BackendRenderRequest
): Promise<BackendRenderResponse> {
  const response = await fetch(`${API_BASE}/api/render`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Backend render failed: ${response.status} ${errorText}`)
  }

  return await response.json() as BackendRenderResponse
}