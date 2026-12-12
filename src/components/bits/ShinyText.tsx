/** React Bits–style ShinyText: a light sweep travels across the text. */
export function ShinyText({ text, className = '', speed = 3 }: { text: string; className?: string; speed?: number }) {
  return <span className={`shiny-text ${className}`} style={{ animationDuration: `${speed}s` }}>{text}</span>
}
