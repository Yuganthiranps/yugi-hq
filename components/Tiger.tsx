// Original geometric tiger mark for Yugi HQ.
export default function Tiger({ size = 200, title = "Yugi HQ tiger" }: { size?: number | string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={title}>
      <circle cx="48" cy="50" r="24" fill="#e11d2e"/><circle cx="152" cy="50" r="24" fill="#e11d2e"/><circle cx="48" cy="50" r="12" fill="#fff"/><circle cx="152" cy="50" r="12" fill="#fff"/>
      <path d="M100 34C150 34 178 62 178 108C178 154 144 182 100 182C56 182 22 154 22 108C22 62 50 34 100 34Z" fill="#e11d2e"/>
      <path d="M22 112L44 104L38 118L58 116L48 132L70 136L64 166C40 158 23 138 22 112Z" fill="#fff"/><path d="M178 112L156 104L162 118L142 116L152 132L130 136L136 166C160 158 177 138 178 112Z" fill="#fff"/>
      <path d="M100 112C124 112 140 126 140 146C140 166 122 178 100 178C78 178 60 166 60 146C60 126 76 112 100 112Z" fill="#fff"/>
      <ellipse cx="72" cy="94" rx="19" ry="12" fill="#fff"/><ellipse cx="128" cy="94" rx="19" ry="12" fill="#fff"/>
      <path d="M58 98Q72 84 88 95Q72 104 58 98Z" fill="#1a0a0c"/><path d="M142 98Q128 84 112 95Q128 104 142 98Z" fill="#1a0a0c"/><circle cx="76" cy="94" r="2.6" fill="#fff"/><circle cx="124" cy="94" r="2.6" fill="#fff"/>
      <path d="M100 40L91 57L100 74L109 57Z" fill="#1a0a0c"/><path d="M70 46Q83 54 85 70Q74 61 63 59Z" fill="#1a0a0c"/><path d="M130 46Q117 54 115 70Q126 61 137 59Z" fill="#1a0a0c"/>
      <path d="M22 90L47 96L24 103Z" fill="#1a0a0c"/><path d="M27 70L52 82L31 86Z" fill="#1a0a0c"/><path d="M178 90L153 96L176 103Z" fill="#1a0a0c"/><path d="M173 70L148 82L169 86Z" fill="#1a0a0c"/>
      <path d="M86 122Q100 114 114 122Q108 134 100 138Q92 134 86 122Z" fill="#1a0a0c"/>
      <path d="M100 138V148M100 148Q90 158 80 150M100 148Q110 158 120 150" stroke="#1a0a0c" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <g fill="#1a0a0c"><circle cx="78" cy="138" r="2.4"/><circle cx="71" cy="146" r="2.4"/><circle cx="82" cy="148" r="2.4"/><circle cx="122" cy="138" r="2.4"/><circle cx="129" cy="146" r="2.4"/><circle cx="118" cy="148" r="2.4"/></g>
    </svg>
  );
}
