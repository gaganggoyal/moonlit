export const flying = (zone: string) => ['jet', 'plane', 'helicopter', 'ash'].includes(zone)
export const room = {
  code: '',
  message: 'Fly with up to 7 friends',
  join: (_code: string) => {},
  leave: () => {},
}
