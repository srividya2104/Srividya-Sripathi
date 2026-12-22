// A separate foreground plane. The open center exposes the real doorway.
export default function OuterArch() {
  const opening = 'M185 740V320 Q185 153 500 48 Q815 153 815 320V740'
  return <svg viewBox="0 0 1000 700" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="limestone" x2="0" y2="1">
        <stop stopColor="#24232a"/>
        <stop offset=".6" stopColor="#13131b"/>
        <stop offset="1" stopColor="#08080e"/>
      </linearGradient>
      <pattern id="blocks" width="240" height="124" patternUnits="userSpaceOnUse">
        <rect width="240" height="124" fill="#10111a"/>
        <path d="M0 0H240M0 62H240M1 0V62M121 62V124" stroke="#05050a" strokeWidth="4"/>
        <path d="M0 3H240M0 65H240" stroke="#29252a"/>
      </pattern>
      <radialGradient id="shade">
        <stop offset=".35" stopColor="#020308" stopOpacity="0"/>
        <stop offset=".78" stopColor="#03040a" stopOpacity=".32"/>
        <stop offset="1" stopColor="#020308" stopOpacity=".86"/>
      </radialGradient>
      <g id="pillar">
        <path d="M78 289H182V720H78Z" fill="url(#limestone)"/>
        {[86,112,139,165].map(x=><g key={x}>
          <path d={'M'+x+' 320v390'} stroke="#07070c" strokeWidth="22"/>
          <path d={'M'+(x+6)+' 320v390'} stroke="#40322a" strokeWidth="5"/>
        </g>)}
        <path d="M64 286H187V304L179 327H83L64 304Z M83 620H180L190 660V710H60V660Z"
          fill="url(#limestone)" stroke="#4d392b" strokeWidth="2"/>
        <path d="M64 297H187M80 317H181M78 640H185M60 661H190" stroke="#735036" strokeWidth="3"/>
      </g>
    </defs>
    <path d={'M-10 -10H1010V750H-10Z '+opening+'Z'} fill="url(#blocks)" fillRule="evenodd"/>
    {[[202,'#06060c'],[190,'#332d2b'],[182,'#12121a'],[146,'#493828'],[140,'#07070c'],[106,'#242229'],[64,'#080810'],[48,'#48332a'],[42,'#131018'],[10,'#785339'],[6,'#211a19']].map(([width,color])=>
      <path key={width} d={opening} fill="none" stroke={color} strokeWidth={width}
        transform={'translate(500 320) scale('+(1+width/630)+' '+(1+width/544)+') translate(-500 -320)'}/>
    )}
    <use href="#pillar"/><use href="#pillar" transform="translate(1000) scale(-1 1)"/>
    <path d="M470 0H530L513 45L500 61L487 45Z" fill="url(#limestone)" stroke="#765333" strokeWidth="2"/>
    <rect width="1000" height="700" fill="url(#shade)"/>
  </svg>
}
