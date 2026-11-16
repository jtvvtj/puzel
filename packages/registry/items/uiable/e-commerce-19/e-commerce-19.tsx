"use client"

import { Fragment } from "react"

// shadcn
import { Card, CardContent } from "@reg/shadcn/card/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@reg/shadcn/item/item"
import { Separator } from "@reg/shadcn/separator/separator"

// third-party
import { cn } from "@reg/lib/utils"

// assets
import { CreditCard, Gift, MessageCircleMore, Truck } from "lucide-react"

// constants
const features = [
  {
    id: "1",
    title: "Packaging",
    subtitle: "97% positive",
    icon: Gift,
    iconClass: "text-purple-500 dark:text-purple-400",
  },
  {
    id: "2",
    title: "Fast Delivery",
    subtitle: "Start From $10",
    icon: Truck,
    iconClass: "text-emerald-500 dark:text-emerald-400",
  },
  {
    id: "3",
    title: "Great Feedback",
    subtitle: "97% positive",
    icon: MessageCircleMore,
    iconClass: "text-amber-500 dark:text-amber-400",
  },
  {
    id: "4",
    title: "Secure Payment",
    subtitle: "100% secured",
    icon: CreditCard,
    iconClass: "text-blue-600 dark:text-blue-400",
  },
]

// types
interface Ecommerce19Props {
  /** "card" = coloured icons inside a raised card, "plain" = monochrome icons in outlined circles, no card */
  variant?: "card" | "plain"
}

//  ------------------------------ | E - COMMERCE 19 | ------------------------------  //

export default function Ecommerce19({ variant = "card" }: Ecommerce19Props) {
  const plain = variant === "plain"

  const grid = (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:flex lg:items-center lg:gap-0">
      {features.map((feature, index) => (
        <Fragment key={feature.id}>
          {index > 0 && (
            <Separator
              orientation="vertical"
              className={cn(
                "hidden h-12 shrink-0 bg-slate-200/80 lg:block dark:bg-slate-800",
                plain && "self-center!"
              )}
            />
          )}
          <Item
            className={cn(
              "flex-row gap-4.5 rounded-none border-0 bg-transparent p-0 lg:flex-1 lg:justify-center",
              index !== 0 && "lg:pl-8",
              index !== features.length - 1 && "lg:pr-8"
            )}
          >
            {plain ? (
              <ItemMedia className="size-14 rounded-full border-2 border-slate-200 transition-transform duration-300 group-hover/item:scale-105 sm:size-16 dark:border-slate-800">
                <feature.icon className="size-7 text-slate-900 dark:text-slate-100" />
              </ItemMedia>
            ) : (
              <ItemMedia>
                <feature.icon
                  className={cn(
                    "size-10 transition-transform duration-300 group-hover/item:scale-105",
                    feature.iconClass
                  )}
                />
              </ItemMedia>
            )}
            <ItemContent className="gap-0.5">
              <ItemTitle className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-slate-100">
                {feature.title}
              </ItemTitle>
              <ItemDescription className="text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                {feature.subtitle}
              </ItemDescription>
            </ItemContent>
          </Item>
        </Fragment>
      ))}
    </div>
  )

  return (
    <section
      className={cn(
        "py-10 text-slate-900 sm:py-14 lg:py-20 dark:bg-slate-950 dark:text-slate-100",
        plain ? "bg-white" : "bg-slate-50"
      )}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {plain ? (
          <div className="w-full">{grid}</div>
        ) : (
          <Card className="mb-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="p-6 sm:p-8 lg:p-10">
              <div className="mx-auto w-fit sm:w-full">{grid}</div>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  )
}

export { Ecommerce19 }
