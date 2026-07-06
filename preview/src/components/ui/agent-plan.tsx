"use client"

import React, { useMemo, useState } from "react"
import { AnimatePresence, LayoutGroup, motion } from "framer-motion"
import type { Variants } from "framer-motion"
import {
  CheckCircle2Icon,
  CircleAlertIcon,
  CircleDotDashedIcon,
  CircleIcon,
  CircleXIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

export type AgentPlanStatus = "completed" | "in-progress" | "pending" | "need-help" | "failed"

export type AgentPlanSubtask = {
  id: string
  title: string
  description: string
  status: AgentPlanStatus
  priority?: "high" | "medium" | "low"
  tools?: string[]
}

export type AgentPlanTask = {
  id: string
  title: string
  description: string
  status: AgentPlanStatus
  priority?: "high" | "medium" | "low"
  level?: number
  dependencies?: string[]
  subtasks: AgentPlanSubtask[]
}

const statusLabels: Record<AgentPlanStatus, string> = {
  completed: "completed",
  "in-progress": "in progress",
  pending: "pending",
  "need-help": "needs input",
  failed: "blocked",
}

function StatusIcon({ status, compact = false }: { status: AgentPlanStatus; compact?: boolean }) {
  const className = compact ? "size-3.5" : "size-4"
  if (status === "completed") return <CheckCircle2Icon className={cn(className, "text-[var(--brand-green-2)]")} />
  if (status === "in-progress") return <CircleDotDashedIcon className={cn(className, "text-[var(--brand-blue-3)]")} />
  if (status === "need-help") return <CircleAlertIcon className={cn(className, "text-[var(--brand-blue-4)]")} />
  if (status === "failed") return <CircleXIcon className={cn(className, "text-[var(--brand-blue-5)]")} />
  return <CircleIcon className={cn(className, "text-muted-foreground")} />
}

function statusBadgeClass(status: AgentPlanStatus) {
  if (status === "completed") return "bg-[rgb(51_196_129/0.14)] text-[var(--brand-green-4)]"
  if (status === "in-progress") return "bg-[rgb(84_218_255/0.18)] text-[var(--brand-blue-4)]"
  if (status === "need-help") return "bg-[rgb(0_120_212/0.1)] text-[var(--brand-blue-5)]"
  if (status === "failed") return "bg-[rgb(15_52_100/0.08)] text-[var(--brand-blue-5)]"
  return "bg-muted text-muted-foreground"
}

export function AgentPlan({
  tasks,
  defaultExpanded,
  title = "Agent plan",
  className,
}: {
  tasks: AgentPlanTask[]
  defaultExpanded?: string[]
  title?: string
  className?: string
}) {
  const [expandedTasks, setExpandedTasks] = useState<string[]>(() => defaultExpanded || tasks.slice(0, 2).map((task) => task.id))
  const [expandedSubtasks, setExpandedSubtasks] = useState<Record<string, boolean>>({})
  const prefersReducedMotion = useMemo(() => (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ), [])
  const animationType = prefersReducedMotion ? "tween" : "spring"

  const completed = tasks.filter((task) => task.status === "completed").length

  function toggleTaskExpansion(taskId: string) {
    setExpandedTasks((current) => current.includes(taskId) ? current.filter((id) => id !== taskId) : [...current, taskId])
  }

  function toggleSubtaskExpansion(taskId: string, subtaskId: string) {
    const key = `${taskId}-${subtaskId}`
    setExpandedSubtasks((current) => ({ ...current, [key]: !current[key] }))
  }

  const taskVariants: Variants = {
    hidden: { opacity: 0, y: prefersReducedMotion ? 0 : -5 },
    visible: { opacity: 1, y: 0, transition: { type: animationType, stiffness: 500, damping: 30, duration: prefersReducedMotion ? 0.2 : undefined } },
    exit: { opacity: 0, y: prefersReducedMotion ? 0 : -5, transition: { duration: 0.15 } },
  }

  const subtaskListVariants: Variants = {
    hidden: { opacity: 0, height: 0, overflow: "hidden" },
    visible: { height: "auto", opacity: 1, overflow: "visible", transition: { duration: 0.25, staggerChildren: prefersReducedMotion ? 0 : 0.04, when: "beforeChildren", ease: [0.2, 0.65, 0.3, 0.9] as const } },
    exit: { height: 0, opacity: 0, overflow: "hidden", transition: { duration: 0.2, ease: [0.2, 0.65, 0.3, 0.9] as const } },
  }

  const subtaskVariants: Variants = {
    hidden: { opacity: 0, x: prefersReducedMotion ? 0 : -10 },
    visible: { opacity: 1, x: 0, transition: { type: animationType, stiffness: 500, damping: 25, duration: prefersReducedMotion ? 0.2 : undefined } },
    exit: { opacity: 0, x: prefersReducedMotion ? 0 : -10, transition: { duration: 0.15 } },
  }

  return (
    <div data-agent-plan className={cn("h-full overflow-auto bg-background text-foreground", className)}>
      <motion.div
        className="overflow-hidden rounded-lg border bg-card shadow-sm"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.2, 0.65, 0.3, 0.9] } }}
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{completed} of {tasks.length} sections complete</p>
          </div>
          <span className="rounded-md bg-[rgb(84_218_255/0.18)] px-2 py-1 text-xs font-medium text-[var(--brand-blue-5)]">{Math.round((completed / Math.max(tasks.length, 1)) * 100)}%</span>
        </div>
        <LayoutGroup>
          <ul className="overflow-hidden p-3">
            {tasks.map((task, index) => {
              const expanded = expandedTasks.includes(task.id)
              const completedTask = task.status === "completed"
              return (
                <motion.li key={task.id} className={cn(index !== 0 && "mt-1 pt-2")} initial="hidden" animate="visible" variants={taskVariants}>
                  <motion.button
                    type="button"
                    className="group flex w-full items-center rounded-md px-3 py-2 text-left"
                    onClick={() => toggleTaskExpansion(task.id)}
                    whileHover={{ backgroundColor: "rgba(0,120,212,0.06)", transition: { duration: 0.2 } }}
                  >
                    <span className="mr-2 shrink-0"><StatusIcon status={task.status} /></span>
                    <span className="mr-3 min-w-0 flex-1">
                      <span className={cn("block truncate text-sm font-medium", completedTask && "text-muted-foreground line-through")}>{task.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{task.description}</span>
                    </span>
                    <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium", statusBadgeClass(task.status))}>{statusLabels[task.status]}</span>
                  </motion.button>

                  <AnimatePresence mode="wait">
                    {expanded && task.subtasks.length > 0 ? (
                      <motion.div className="relative overflow-hidden" variants={subtaskListVariants} initial="hidden" animate="visible" exit="hidden" layout>
                        <div className="absolute bottom-1 top-1 left-[1.35rem] border-l-2 border-dashed border-[rgb(0_120_212/0.18)]" />
                        <ul className="mt-1 mr-2 mb-1.5 ml-3">
                          {task.subtasks.map((subtask) => {
                            const subtaskKey = `${task.id}-${subtask.id}`
                            const subtaskExpanded = expandedSubtasks[subtaskKey]
                            return (
                              <motion.li key={subtask.id} className="flex flex-col py-0.5 pl-6" variants={subtaskVariants} initial="hidden" animate="visible" exit="exit" layout>
                                <motion.button
                                  type="button"
                                  className="flex w-full items-center rounded-md p-1 text-left"
                                  onClick={() => toggleSubtaskExpansion(task.id, subtask.id)}
                                  whileHover={{ backgroundColor: "rgba(0,120,212,0.05)", transition: { duration: 0.2 } }}
                                  layout
                                >
                                  <span className="mr-2 shrink-0"><StatusIcon status={subtask.status} compact /></span>
                                  <span className={cn("min-w-0 flex-1 truncate text-sm", subtask.status === "completed" && "text-muted-foreground line-through")}>{subtask.title}</span>
                                  <span className={cn("ml-2 rounded px-1.5 py-0.5 text-[10px] font-medium", statusBadgeClass(subtask.status))}>{statusLabels[subtask.status]}</span>
                                </motion.button>
                                <AnimatePresence mode="wait">
                                  {subtaskExpanded ? (
                                    <motion.div className="mt-1 ml-1.5 overflow-hidden border-l border-dashed border-[rgb(0_120_212/0.2)] pl-5 text-xs text-muted-foreground" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: [0.2, 0.65, 0.3, 0.9] }} layout>
                                      <p className="py-1">{subtask.description}</p>
                                      {subtask.tools?.length ? <div className="mb-1 mt-0.5 flex flex-wrap gap-1">{subtask.tools.map((tool) => <span key={tool} className="rounded bg-[rgb(51_196_129/0.12)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--brand-green-4)]">{tool}</span>)}</div> : null}
                                    </motion.div>
                                  ) : null}
                                </AnimatePresence>
                              </motion.li>
                            )
                          })}
                        </ul>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </motion.li>
              )
            })}
          </ul>
        </LayoutGroup>
      </motion.div>
    </div>
  )
}

export default AgentPlan
