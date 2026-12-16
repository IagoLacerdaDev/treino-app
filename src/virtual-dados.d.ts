declare module 'virtual:dados' {
  const brutos: import('./dados/carregar').Brutos;
  export default brutos;
  export const midia: import('./dados/carregar').Midia;
}
