import { useContext } from 'react';
import { ToastContext } from './toastContextDef';

export default function useToast() {
  return useContext(ToastContext);
}
