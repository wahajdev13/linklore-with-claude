import { useCallback } from "react"
import Particles, { ParticlesProvider } from "@tsparticles/react"
import { loadSlim } from "@tsparticles/slim"

export default function ParticlesBg(){
const init = useCallback(async engine => {
await loadSlim(engine)
}, [])

return <ParticlesProvider init={init}>
<Particles options={{
background:{color:"#000000"},
fullScreen:{enable:true,zIndex:0},
particles:{
number:{value:50},
move:{enable:true,speed:1},
color:{value:["#8b5cf6","#ec4899"]},
size:{value:3}
}
}}/>
</ParticlesProvider>
}
