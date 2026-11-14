import { Spotify } from '@reg/tailark/brand-logos/spotify'
import { SupabaseFull } from '@reg/tailark/brand-logos/supabase'
import { Hulu } from '@reg/tailark/brand-logos/hulu'
import { FirebaseFull } from '@reg/tailark/brand-logos/firebase'
import { Beacon } from '@reg/tailark/brand-logos/beacon'
import { Bolt } from '@reg/tailark/brand-logos/bolt'
import { Claude } from '@reg/tailark/brand-logos/claude'
import { VercelFull } from '@reg/tailark/brand-logos/vercel'
import Link from './next-link'
import { ChevronsRight } from 'lucide-react'

export default function LogoCloud() {
    return (
        <section className="bg-background py-16">
            <div className="group relative m-auto max-w-5xl px-6">
                <div className="absolute inset-0 z-10 flex scale-95 items-center justify-center opacity-0 duration-500 group-hover:scale-100 group-hover:opacity-100">
                    <Link
                        href="/"
                        className="block text-sm duration-150 hover:opacity-75"
                    >
                        <span> See the network</span>

                        <ChevronsRight className="ml-1 inline-block size-3" />
                    </Link>
                </div>
                <div className="group-hover:blur-xs **:fill-foreground mx-auto grid max-w-2xl grid-cols-3 gap-x-12 gap-y-8 transition-all duration-500 group-hover:opacity-50 sm:gap-x-16 sm:gap-y-14 md:grid-cols-4">
                    <div className="flex items-center">
                        <Bolt className="mx-auto h-5 w-full" />
                    </div>
                    <div className="flex items-center">
                        <VercelFull className="mx-auto h-4 w-full" />
                    </div>
                    <div className="flex items-center">
                        <SupabaseFull className="mx-auto h-6" />
                    </div>
                    <div className="flex items-center">
                        <Hulu className="mx-auto h-4 w-full" />
                    </div>
                    <div className="flex items-center">
                        <Spotify className="mx-auto h-6 w-full" />
                    </div>
                    <div className="flex items-center">
                        <FirebaseFull className="mx-auto h-6 w-full" />
                    </div>
                    <div className="hidden items-center sm:flex">
                        <Beacon className="mx-auto h-4 w-full" />
                    </div>

                    <div className="hidden items-center sm:flex">
                        <Claude className="mx-auto h-5 w-full" />
                    </div>
                </div>
            </div>
        </section>
    )
}

export { LogoCloud }
