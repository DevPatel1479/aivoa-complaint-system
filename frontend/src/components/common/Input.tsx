import {
  forwardRef,
  
} from "react";

import type { InputHTMLAttributes } from "react";

import { cn } from "../../utils/helpers";

const Input = forwardRef<
HTMLInputElement,
InputHTMLAttributes<HTMLInputElement>
>((props, ref) => {

  return (

    <input

      ref={ref}

      {...props}

      className={cn(

        "w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-primary",

        props.className

      )}

    />

  );

});

Input.displayName = "Input";

export default Input;