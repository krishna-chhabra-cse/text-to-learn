import React from 'react'
import {Slot} from '@radix-ui/react-slot'
import {cva} from 'class-variance-authority'

// Composition follows the shadcn/ui Button pattern. Keep real links for Auth0.
const variants=cva('auth-action',{variants:{variant:{google:'google-auth',outline:'signup-auth',solid:'login-auth'}}})
export function Button({asChild=false,variant='solid',...props}){
 const Tag=asChild?Slot:'button'
 return <Tag {...props} className={variants({variant})}/>
}
export function GoogleMark(){
 return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19">
 <path fill="#4285F4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.33v2.76h3.57c2.09-1.93 3.29-4.77 3.29-8.1Z"/>
 <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.05-3.72 1.05-2.86 0-5.28-1.93-6.15-4.53H2.17v2.84A11 11 0 0 0 12 23Z"/>
 <path fill="#FBBC05" d="M5.85 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.17a11 11 0 0 0 0 9.88Z"/>
 <path fill="#EA4335" d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.83 6.06L5.85 9.9C6.72 7.3 9.14 5.37 12 5.37Z"/>
 </svg>
}
