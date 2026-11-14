import { Gemini } from '@reg/tailark/brand-logos/gemini'
import { Replit } from '@reg/tailark/brand-logos/replit'
import { MediaWiki } from '@reg/tailark/brand-logos/media-wiki'
import { MagicUI } from '@reg/tailark/brand-logos/magic-ui'
import { VSCodium } from '@reg/tailark/brand-logos/vs-codium'
import { GooglePaLM } from '@reg/tailark/brand-logos/google-palm'

export default function Integrations() {
    return (
        <section>
            <div className="mx-auto max-w-5xl px-6 py-8">
                <div className="flex flex-wrap items-center gap-4">
                    <p className="text-muted-foreground font-medium">Integrate with : </p>
                    <div className="max-w-2xs flex flex-wrap gap-3 divide-x *:pr-3">
                        <div>
                            <Gemini className="m-auto size-5" />
                        </div>
                        <div>
                            <GooglePaLM className="m-auto size-5" />
                        </div>
                        <div>
                            <Replit className="m-auto size-5" />
                        </div>
                        <div>
                            <MediaWiki className="m-auto size-5" />
                        </div>
                        <div>
                            <MagicUI className="m-auto size-5" />
                        </div>
                        <div>
                            <VSCodium className="m-auto size-5" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

export { Integrations }
