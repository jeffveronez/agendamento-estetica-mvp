import { LoaderCircle } from 'lucide-react'
import Logo from './Logo'

export default function AuthLoadingScreen({
  label = 'Verificando acesso...',
}) {
  return (
    <div className="grid min-h-screen place-items-center bg-cream px-6 text-center">
      <div>
        <div className="flex justify-center">
          <Logo />
        </div>
        <LoaderCircle
          className="mx-auto mt-8 size-5 animate-spin text-emerald-deep"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">{label}</p>
      </div>
    </div>
  )
}
