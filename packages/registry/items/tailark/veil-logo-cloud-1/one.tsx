import React from 'react'
import { Beacon } from '@reg/tailark/brand-logos/beacon'
import { Bolt } from '@reg/tailark/brand-logos/bolt'
import { Cisco } from '@reg/tailark/brand-logos/cisco'
import { Hulu } from '@reg/tailark/brand-logos/hulu'
import { SupabaseFull } from '@reg/tailark/brand-logos/supabase'
import { Spotify } from '@reg/tailark/brand-logos/spotify'
import { VercelFull } from '@reg/tailark/brand-logos/vercel'
import { Linear } from '@reg/tailark/brand-logos/linear'

export default function LogoCloud() {
    return (
        <section className="bg-background @container py-12">
            <div className="mx-auto max-w-xl px-6">
                <div className="**:fill-foreground @xl:grid-cols-4 grid grid-cols-3 gap-x-8 gap-y-12 *:flex *:items-center *:justify-center">
                    <div>
                        <VercelFull className="h-3.5 w-full" />
                    </div>
                    <div>
                        <Spotify className="h-4.5 w-full" />
                    </div>

                    <div>
                        <SupabaseFull className="h-5" />
                    </div>
                    <div>
                        <Hulu className="h-3.5 w-full" />
                    </div>
                    <div>
                        <Bolt className="h-4 w-full" />
                    </div>
                    <div>
                        <Linear className="size-4" />
                    </div>
                    <div>
                        <Cisco className="h-5 w-full" />
                    </div>
                    <div>
                        <Beacon className="h-3.5 w-full" />
                    </div>
                </div>
            </div>
        </section>
    )
}

export { LogoCloud }
