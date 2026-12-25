import type { Database } from './database.types'

export type Report = Database['public']['Tables']['reports']['Row']
export type ReportWithTags = Report & {
  report_tags?: ReportTag[]
}
export type ReportInsert = Database['public']['Tables']['reports']['Insert']
export type ReportUpdate = Database['public']['Tables']['reports']['Update']

export type ReportItem = Database['public']['Tables']['report_items']['Row']
export type ReportItemInsert = Database['public']['Tables']['report_items']['Insert']

export const TemplateType = {
  General: 'general',
  Meeting: 'meeting',
  MeetingSimple: 'meeting_simple',
  Weekly: 'weekly_report',
  Briefing: 'briefing',
  YouthPolicyUpdate: 'youth_policy_update',
  Announcement: 'announcement',
  Task: 'task',
} as const

export type TemplateType = (typeof TemplateType)[keyof typeof TemplateType]
export type ReportTemplateType = Exclude<TemplateType, 'general' | 'announcement' | 'task'>
export type ReportStatus = Database['public']['Tables']['reports']['Row']['status']

export const ItemType = {
  SubmissionMethod: 'submission_method',
  Detail: 'detail',
  Note: 'note',
  Agenda: 'agenda',
  Link: 'link',
  MeetingTime: 'meeting_time',
  MeetingEndTime: 'meeting_end_time',
  Location: 'location',
  Participants: 'participants',
  Materials: 'materials',
} as const

export type ItemType = (typeof ItemType)[keyof typeof ItemType]

export type DocumentTemplate = Database['public']['Tables']['document_templates']['Row']
export type DocumentTemplateVersion =
  Database['public']['Tables']['document_template_versions']['Row']
export type KeyNote = Database['public']['Tables']['key_notes']['Row']
export type KeyNoteLink = Database['public']['Tables']['key_note_links']['Row']
export type KeyNoteCategory = KeyNote['category']

// Relational Tagging
export interface Tag {
  id: string
  name: string
  user_id?: string
}

export interface ReportTag {
  report_id: string
  tag_id: string
  tags?: Tag
}

// Calendar Support
export interface CalendarEvent {
  id: string
  date: string // ISO string or YYYY-MM-DD
  title: string
  status: string
  importance?: boolean
  meta?: unknown // 存放原始物件或其他自定義資訊
}
