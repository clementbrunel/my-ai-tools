/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set by `npm run build:preview`: static build with an in-browser mock backend. */
  readonly VITE_PREVIEW?: string
  /** Commit and date shown in the preview badge. */
  readonly VITE_PREVIEW_COMMIT?: string
  readonly VITE_PREVIEW_BUILT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
