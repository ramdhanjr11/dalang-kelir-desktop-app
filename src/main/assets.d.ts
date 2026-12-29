/** electron-vite copies the file next to the code and gives its path. */
declare module '*?asset' {
  const path: string;
  export default path;
}
