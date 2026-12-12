import { useState } from 'react'
import { demo } from '../../store'
import { Switch } from '../../components/ui'
import { Header } from './MenuView'

export function SettingsView() {
  const [open, setOpen] = useState(true)
  const [sound, setSound] = useState(false)
  const [auto, setAuto] = useState(false)
  return (
    <div className="max-w-2xl space-y-4">
      <Header title="Settings" sub="Restaurant profile and preferences." />
      <div className="glass divide-y divide-white/[0.05] rounded-2xl">
        <Field k="Restaurant name" v="Shahi Karahi House" />
        <Field k="Address" v="Circular Road, Narowal" />
        <Field k="Opening hours" v="12:00 pm — 1:00 am" />
        <Field k="Average prep time" v="18 min" />
        <Toggle k="Accepting orders" on={open} set={setOpen} />
        <Toggle k="Auto-accept new orders" on={auto} set={setAuto} />
        <Toggle k="Order sound" on={sound} set={setSound} />
      </div>
      <button onClick={demo.reset} className="btn bg-alert/10 text-alert hover:bg-alert/20">Reset demo data</button>
    </div>
  )
}
function Field({ k, v }: { k: string; v: string }) {
  return <div className="flex items-center justify-between p-4 text-sm"><span className="text-muted">{k}</span><span>{v}</span></div>
}
function Toggle({ k, on, set }: { k: string; on: boolean; set: (b: boolean) => void }) {
  return <div className="flex items-center justify-between p-4 text-sm"><span className="text-muted">{k}</span><Switch on={on} onChange={set} /></div>
}
