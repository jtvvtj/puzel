"use client"

import { useEffect as useThemeEffect, useState as useThemeState } from "react"

/** Sustituto local de `useTheme` (next-themes): lee y escribe la clase `dark` de <html>. */
function useTheme() {
  const read = () =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light"
  const [theme, setState] = useThemeState(read)
  useThemeEffect(() => {
    const mo = new MutationObserver(() => setState(read()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [])
  const setTheme = (t: string) => document.documentElement.classList.toggle("dark", t === "dark")
  return { theme, resolvedTheme: theme, systemTheme: theme, setTheme, themes: ["light", "dark"] }
}

import { Button } from "@reg/shadcn/button/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@reg/shadcn/card/card"
import { Input } from "@reg/shadcn/input/input"
import { Label } from "@reg/shadcn/label/label"
import { ShineBorder } from "@reg/magicui/shine-border/shine-border"

export default function ShineBorderDemo2() {
  const theme = useTheme()
  return (
    <Card className="relative overflow-hidden">
      <ShineBorder shineColor={theme.theme === "dark" ? "white" : "black"} />
      <CardHeader>
        <CardTitle>Login</CardTitle>
        <CardDescription>
          Enter your credentials to access your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="name@example.com" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" />
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter>
        <Button className="w-full">Sign In</Button>
      </CardFooter>
    </Card>
  )
}
