"use client"

import { AccountAccessCard } from "@reg/spectrumui/account-access-card/account-access-card"

export default function AccountAccessCardDemo() {
  return (
    <div className="flex w-full justify-center py-8">
      <div className="w-full max-w-[360px]">
        <AccountAccessCard />
      </div>
    </div>
  )
}

export { AccountAccessCardDemo }
