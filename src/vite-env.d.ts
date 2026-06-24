/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** optional bearer token for writes — left unset for the default single-user setup */
  readonly VITE_WRITE_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
