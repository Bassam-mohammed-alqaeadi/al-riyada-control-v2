"use client"
import { useEffect,useRef } from "react"
import { OperationFeedback,type OperationResult } from "./operation-feedback"
export function OperationFeedbackModal({busy,result,busyLabel,onDismiss}:{busy:boolean;result:OperationResult|null;busyLabel?:string;onDismiss:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);const open=busy||!!result
  useEffect(()=>{const dialog=ref.current;if(!dialog)return;if(open&&!dialog.open)dialog.showModal();else if(!open&&dialog.open)dialog.close()},[open])
  return <dialog ref={ref} aria-label={busyLabel??"نتيجة العملية"} className="shared-modal shared-modal--glass shared-modal--feedback" dir="rtl" onCancel={e=>{e.preventDefault();if(!busy)onDismiss()}}>{open&&<OperationFeedback busy={busy} result={result} busyLabel={busyLabel} onDismiss={onDismiss}/>}</dialog>
}
