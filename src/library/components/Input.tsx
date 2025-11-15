import * as React from "react"
import { Primitive } from "@radix-ui/react-primitive"

import { cn } from "@/lib/utils"

type PrimitiveInputElement = React.ElementRef<typeof Primitive.input>
type PrimitiveInputProps = React.ComponentPropsWithoutRef<typeof Primitive.input>

const Input = React.forwardRef<PrimitiveInputElement, PrimitiveInputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <Primitive.input
        type={type}
        ref={ref}
        className={cn(
          "flex h-10 w-full rounded-md border border-[hsl(var(--color-input))] bg-[hsl(var(--color-background))] px-3 py-2 text-base ring-offset-[hsl(var(--color-background))] file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[hsl(var(--color-foreground))] placeholder:text-[hsl(var(--color-muted-foreground))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--color-ring))] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
