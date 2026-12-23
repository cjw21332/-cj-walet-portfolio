const paths = {
  right: 'M4 12h15M13 6l6 6-6 6', left: 'M20 12H5M11 6l-6 6 6 6', out: 'M8 16 17 7M9 7h8v8', down: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  close: 'M6 6l12 12M18 6 6 18', menu: 'M4 8h16M4 16h16', mail: 'M4 6h16v12H4zM4.5 6.5 12 13l7.5-6.5', code: 'M8.5 7 4 12l4.5 5M15.5 7l4.5 5-4.5 5',
  screens: 'M3 5h13v10H3zM8 19h13V9', sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z', pause: 'M9 6v12M15 6v12', play: 'M8 5.5v13l10.5-6.5z', check: 'M5 12.5 10 17.5 19.5 7',
}
export function Icon({ name, size = 19 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d={paths[name]} /></svg>
}
