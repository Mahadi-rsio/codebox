import { Toaster as Sonner, type ToasterProps } from 'sonner'

export { toast } from 'sonner'

export function Toaster(props: ToasterProps) {
  return <Sonner theme="dark" className="shadcn-toaster" closeButton {...props} />
}
