import {



forwardRef,

} from "react";

import  type  {SelectHTMLAttributes}  from "react";


import { cn } from "../../utils/helpers";



const Select=

forwardRef<

HTMLSelectElement,

SelectHTMLAttributes<HTMLSelectElement>

>(

({className,

children,

...props},

ref)=>{

return(

<select

ref={ref}

className={cn(

"w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-primary",

className

)}

{...props}

>

{children}

</select>

);

}

);

Select.displayName="Select";

export default Select;