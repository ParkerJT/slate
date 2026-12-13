/// <reference types="vite/client" />

declare module "*.fountain?raw" {
  const content: string;
  export default content;
}

declare module "*.fountain" {
  const content: string;
  export default content;
}
