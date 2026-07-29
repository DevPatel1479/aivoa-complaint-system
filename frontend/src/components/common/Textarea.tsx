import {



forwardRef,

} from "react";

import  type  { TextareaHTMLAttributes } from "react";

import { cn } from "../../utils/helpers";

const Textarea =

forwardRef<

HTMLTextAreaElement,

TextareaHTMLAttributes<HTMLTextAreaElement>

>(

({ className,

...props },

ref)=>{

return(

<textarea

ref={ref}

className={cn(

"w-full rounded-xl border border-border p-4 outline-none focus:ring-2 focus:ring-primary resize-none",

className

)}

{...props}

/>

);

}

);

Textarea.displayName="Textarea";

export default Textarea;