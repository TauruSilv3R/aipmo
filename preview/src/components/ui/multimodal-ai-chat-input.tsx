"use client"

import React, {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
} from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  FileIcon,
  ImageIcon,
  LoaderCircleIcon,
  PaperclipIcon,
  SendHorizontalIcon,
  SquareIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

export type ChatAttachment = {
  id: string
  url: string
  name: string
  contentType: string
  size: number
  file?: File
}

export type ChatMessage = {
  id: string
  content: string
  role: "user" | "assistant" | string
  attachments?: ChatAttachment[]
}

type VisibilityType = "public" | "private" | "unlisted" | string

type SuggestedAction = {
  title: string
  label: string
  action: string
}

const defaultSuggestedActions: SuggestedAction[] = [
  {
    title: "Extract charter fields",
    label: "from uploaded PM evidence",
    action: "Extract the Project Charter fields from the uploaded project evidence.",
  },
  {
    title: "Find missing details",
    label: "sponsor, scope, budget, dates",
    action: "Find the missing sponsor, scope, budget, risk, and timeline fields.",
  },
  {
    title: "Draft follow-up questions",
    label: "before generation",
    action: "Draft concise follow-up questions for the project manager before generating documents.",
  },
  {
    title: "Prepare document package",
    label: "using current notes and files",
    action: "Create the Project Charter and PMO package from the attached files and notes.",
  },
]

function formatAttachmentSize(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

function PureSuggestedActions({
  actions,
  onSelectAction,
}: {
  actions: SuggestedAction[]
  chatId: string
  onSelectAction: (action: string) => void
  selectedVisibilityType: VisibilityType
}) {
  return (
    <div
      data-testid="suggested-actions"
      className="flex w-full gap-2 overflow-x-auto pb-2"
    >
      <AnimatePresence>
        {actions.map((suggestedAction, index) => (
          <motion.div
            key={`${suggestedAction.title}-${index}`}
            className="shrink-0"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ delay: 0.04 * index }}
          >
            <Button
              type="button"
              variant="outline"
              onClick={() => onSelectAction(suggestedAction.action)}
              className="h-auto min-w-[220px] items-start justify-start gap-1 rounded-lg bg-background px-3 py-2.5 text-left hover:border-[var(--brand-blue-2)] hover:bg-muted"
            >
              <div className="flex flex-col items-start gap-1">
                <span className="font-medium text-foreground">
                  {suggestedAction.title}
                </span>
                <span className="whitespace-normal text-xs text-muted-foreground">
                  {suggestedAction.label}
                </span>
              </div>
            </Button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

const SuggestedActions = memo(PureSuggestedActions)

function PreviewAttachment({
  attachment,
  isUploading = false,
}: {
  attachment: ChatAttachment
  isUploading?: boolean
}) {
  const image = attachment.contentType.startsWith("image/") && attachment.url

  return (
    <div data-testid="input-attachment-preview" className="flex w-24 flex-col gap-1">
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-md border bg-muted">
        {image ? (
          <img src={attachment.url} alt={attachment.name} className="size-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-1 px-2 text-center text-xs text-muted-foreground">
            <FileIcon />
            <span className="max-w-full truncate">{attachment.name.split(".").pop()?.toUpperCase() || "FILE"}</span>
          </div>
        )}

        {isUploading ? (
          <div data-testid="input-attachment-loader" className="absolute inset-0 flex items-center justify-center bg-background/70 text-primary">
            <LoaderCircleIcon className="animate-spin" />
          </div>
        ) : null}
      </div>
      <div className="truncate text-xs text-muted-foreground">{attachment.name}</div>
    </div>
  )
}

function PureAttachmentsButton({
  fileInputRef,
  disabled,
}: {
  fileInputRef: React.MutableRefObject<HTMLInputElement | null>
  disabled: boolean
}) {
  return (
    <Button
      data-testid="attachments-button"
      type="button"
      size="icon-sm"
      variant="ghost"
      onClick={(event) => {
        event.preventDefault()
        fileInputRef.current?.click()
      }}
      disabled={disabled}
      aria-label="Attach files"
    >
      <PaperclipIcon />
    </Button>
  )
}

const AttachmentsButton = memo(PureAttachmentsButton)

function PureStopButton({ onStop }: { onStop: () => void }) {
  return (
    <Button
      data-testid="stop-button"
      type="button"
      size="icon-sm"
      onClick={(event) => {
        event.preventDefault()
        onStop()
      }}
      aria-label="Stop generating"
    >
      <SquareIcon />
    </Button>
  )
}

const StopButton = memo(PureStopButton)

function PureSendButton({
  submitForm,
  input,
  uploadQueue,
  attachments,
  canSend,
  isGenerating,
}: {
  submitForm: () => void
  input: string
  uploadQueue: string[]
  attachments: ChatAttachment[]
  canSend: boolean
  isGenerating: boolean
}) {
  const disabled = uploadQueue.length > 0 || !canSend || isGenerating || (input.trim().length === 0 && attachments.length === 0)

  return (
    <Button
      data-testid="send-button"
      type="button"
      size="icon-sm"
      onClick={(event) => {
        event.preventDefault()
        if (!disabled) submitForm()
      }}
      disabled={disabled}
      aria-label="Send message"
    >
      <SendHorizontalIcon />
    </Button>
  )
}

const SendButton = memo(PureSendButton)

function PureMultimodalInput({
  chatId,
  messages,
  attachments,
  setAttachments,
  onSendMessage,
  onStopGenerating,
  isGenerating,
  canSend,
  className,
  selectedVisibilityType,
  suggestedActions = defaultSuggestedActions,
  alwaysShowSuggestions = false,
  placeholder = "Ask AI to read files, fill Project Charter fields, or generate the PMO package...",
  onFilesRejected,
}: {
  chatId: string
  messages: ChatMessage[]
  attachments: ChatAttachment[]
  setAttachments: Dispatch<SetStateAction<ChatAttachment[]>>
  onSendMessage: (params: { input: string; attachments: ChatAttachment[] }) => void | Promise<void>
  onStopGenerating: () => void
  isGenerating: boolean
  canSend: boolean
  className?: string
  selectedVisibilityType: VisibilityType
  suggestedActions?: SuggestedAction[]
  alwaysShowSuggestions?: boolean
  placeholder?: string
  onFilesRejected?: (files: File[], reason: string) => void
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [input, setInput] = useState("")
  const [uploadQueue, setUploadQueue] = useState<string[]>([])

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = "auto"
    textarea.style.height = `${Math.min(textarea.scrollHeight + 2, Math.round(window.innerHeight * 0.36))}px`
  }, [])

  const resetHeight = useCallback(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = "auto"
    textarea.rows = 1
    adjustHeight()
  }, [adjustHeight])

  useEffect(() => {
    adjustHeight()
  }, [adjustHeight, input])

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(event.target.files || [])
      if (!selectedFiles.length) return

      setUploadQueue(selectedFiles.map((file) => file.name))
      fileInputRef.current && (fileInputRef.current.value = "")

      const maxFileSize = 25 * 1024 * 1024
      const validFiles = selectedFiles.filter((file) => file.size <= maxFileSize)
      const invalidFiles = selectedFiles.filter((file) => file.size > maxFileSize)

      if (invalidFiles.length) {
        onFilesRejected?.(invalidFiles, "Files larger than 25 MB were skipped.")
      }

      const nextAttachments = validFiles.map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}`,
        url: URL.createObjectURL(file),
        name: file.name,
        contentType: file.type || "application/octet-stream",
        size: file.size,
        file,
      }))

      setAttachments((currentAttachments) => [...currentAttachments, ...nextAttachments])
      setUploadQueue([])
    },
    [onFilesRejected, setAttachments]
  )

  const handleRemoveAttachment = useCallback(
    (attachmentToRemove: ChatAttachment) => {
      if (attachmentToRemove.url.startsWith("blob:")) URL.revokeObjectURL(attachmentToRemove.url)
      setAttachments((currentAttachments) => currentAttachments.filter((attachment) => attachment.id !== attachmentToRemove.id))
      textareaRef.current?.focus()
    },
    [setAttachments]
  )

  const submitForm = useCallback(() => {
    if (input.trim().length === 0 && attachments.length === 0) return

    const sentInput = input.trim()
    const sentAttachments = attachments
    void Promise.resolve(onSendMessage({ input: sentInput, attachments: sentAttachments }))

    setInput("")
    setAttachments([])
    sentAttachments.forEach((attachment) => {
      if (attachment.url.startsWith("blob:")) URL.revokeObjectURL(attachment.url)
    })
    resetHeight()
    textareaRef.current?.focus()
  }, [attachments, input, onSendMessage, resetHeight, setAttachments])

  const showSuggestedActions = alwaysShowSuggestions || (messages.length === 0 && attachments.length === 0 && uploadQueue.length === 0)
  const attachmentDisabled = isGenerating || uploadQueue.length > 0

  return (
    <div data-ai-chat-input className={cn("relative flex w-full flex-col gap-3", className)}>
      <AnimatePresence>
        {showSuggestedActions ? (
          <motion.div
            key="suggested-actions-container"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.2 }}
          >
            <SuggestedActions
              actions={suggestedActions}
              chatId={chatId}
              selectedVisibilityType={selectedVisibilityType}
              onSelectAction={(action) => {
                setInput(action)
                requestAnimationFrame(() => {
                  adjustHeight()
                  textareaRef.current?.focus()
                })
              }}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <input
        ref={fileInputRef}
        type="file"
        className="fixed -left-4 -top-4 size-px opacity-0"
        multiple
        tabIndex={-1}
        disabled={attachmentDisabled}
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.vsd,.vsdx,.csv,.txt,.md,.json"
        onChange={handleFileChange}
      />

      {(attachments.length > 0 || uploadQueue.length > 0) ? (
        <div data-testid="attachments-preview" className="flex items-end gap-3 overflow-x-auto px-1 pb-1">
          {attachments.map((attachment) => (
            <div key={attachment.id} className="group relative">
              <PreviewAttachment attachment={attachment} />
              <Button
                type="button"
                variant="destructive"
                size="icon-xs"
                className="absolute -right-2 -top-2 opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                onClick={() => handleRemoveAttachment(attachment)}
                aria-label={`Remove ${attachment.name}`}
              >
                <XIcon />
              </Button>
              <div className="mt-0.5 text-[10px] text-muted-foreground">{formatAttachmentSize(attachment.size)}</div>
            </div>
          ))}
          {uploadQueue.map((filename) => (
            <PreviewAttachment
              key={`upload-${filename}`}
              attachment={{ id: `upload-${filename}`, url: "", name: filename, contentType: "", size: 0 }}
              isUploading
            />
          ))}
        </div>
      ) : null}

      <div className="relative rounded-xl border bg-background shadow-sm focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
        <Textarea
          data-testid="multimodal-input"
          ref={textareaRef}
          placeholder={placeholder}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          className="min-h-24 resize-none rounded-xl border-0 bg-transparent pb-12 pr-12 shadow-none focus-visible:ring-0"
          rows={1}
          disabled={!canSend || isGenerating || uploadQueue.length > 0}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              const canSubmit = canSend && !isGenerating && uploadQueue.length === 0 && (input.trim().length > 0 || attachments.length > 0)
              if (canSubmit) submitForm()
            }
          }}
        />

        <div className="absolute bottom-2 left-2 flex items-center gap-1">
          <AttachmentsButton fileInputRef={fileInputRef} disabled={attachmentDisabled} />
          <div className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
            <ImageIcon />
            <span>Files, PDFs, Office docs</span>
          </div>
        </div>

        <div className="absolute bottom-2 right-2">
          {isGenerating ? <StopButton onStop={onStopGenerating} /> : (
            <SendButton
              submitForm={submitForm}
              input={input}
              uploadQueue={uploadQueue}
              attachments={attachments}
              canSend={canSend}
              isGenerating={isGenerating}
            />
          )}
        </div>
      </div>
    </div>
  )
}

const MultimodalAIChatInput = memo(PureMultimodalInput)

export { PureMultimodalInput, MultimodalAIChatInput }
