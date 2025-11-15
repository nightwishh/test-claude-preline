import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/library/components/button-variants";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "flex justify-center pt-1 relative items-center",
        caption_label: "text-sm font-medium",
        nav: "space-x-1 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",
        table: "w-full border-collapse",
        head_row: "",
        head_cell:
          "text-[hsl(var(--color-muted-foreground))] w-9 h-9 font-normal text-[0.8rem] text-center align-middle",
        row: "",
        cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-[hsl(var(--color-accent))]/50 [&:has([aria-selected])]:bg-[hsl(var(--color-accent))] first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
        day: cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "h-9 w-9 p-0 font-normal aria-selected:opacity-100"
        ),
        day_range_end: "day-range-end",
        day_selected:
          "bg-[hsl(var(--color-primary))] text-[hsl(var(--color-primary-foreground))] hover:bg-[hsl(var(--color-primary))] hover:text-[hsl(var(--color-primary-foreground))] focus:bg-[hsl(var(--color-primary))] focus:text-[hsl(var(--color-primary-foreground))]",
        day_today: "bg-[hsl(var(--color-accent))] text-[hsl(var(--color-accent-foreground))]",
        day_outside:
          "day-outside text-[hsl(var(--color-muted-foreground))] opacity-50 aria-selected:bg-[hsl(var(--color-accent))]/50 aria-selected:text-[hsl(var(--color-muted-foreground))] aria-selected:opacity-30",
        day_disabled: "text-[hsl(var(--color-muted-foreground))] opacity-50",
        day_range_middle:
          "aria-selected:bg-[hsl(var(--color-accent))] aria-selected:text-[hsl(var(--color-accent-foreground))]",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, ...props }) => {
          if (orientation === "left") {
            return <ChevronLeft className="h-4 w-4" {...props} />;
          }
          if (orientation === "right") {
            return <ChevronRight className="h-4 w-4" {...props} />;
          }
          if (orientation === "up") {
            return <ChevronLeft className="h-4 w-4 rotate-90" {...props} />;
          }
          if (orientation === "down") {
            return <ChevronLeft className="h-4 w-4 -rotate-90" {...props} />;
          }
          return <ChevronLeft className="h-4 w-4" {...props} />;
        },
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
