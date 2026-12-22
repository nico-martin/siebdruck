declare module 'virtual:siebdruck' {
  export const name: string
  export const files: [
    string,
    () => Promise<{
      config: import('../index.js').Artboard
      default: import('react').ComponentType
    }>,
  ][]
}
