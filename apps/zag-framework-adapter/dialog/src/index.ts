/** The package's whole public surface. */
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPositioner,
  DialogRootProvider,
  DialogTrigger,
  useDialog,
  useDialogContext,
} from "./dialog.jsx";
export type {
  DialogCloseProps,
  DialogContentProps,
  DialogProps,
  DialogRootProviderProps,
  DialogTriggerProps,
  UseDialogProps,
  UseDialogReturn,
} from "./dialog.jsx";
export {
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog-parts.jsx";
export type {
  DialogBodyProps,
  DialogFooterProps,
  DialogHeaderProps,
} from "./dialog-parts.jsx";
export {
  dialogContentVariants,
  dialogOverlayVariants,
} from "./dialog-variants.js";
export type { DialogSize } from "./dialog-variants.js";
