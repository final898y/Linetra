import dayjs from 'dayjs'
import type { User } from '@supabase/supabase-js'
import type {
  DocumentTemplate,
  DocumentTemplateVersion,
  KeyNote,
  KeyNoteLink,
  Report,
  ReportItem,
  Tag,
} from '@/types/models'

export const DEMO_USER_ID = 'demo-guest-user'

export const DEMO_GUEST_USER = {
  id: DEMO_USER_ID,
  email: 'guest@demo.local',
  app_metadata: { provider: 'demo' },
  user_metadata: {
    full_name: '訪客體驗',
  },
  aud: 'authenticated',
  created_at: '2026-01-01T00:00:00.000Z',
} as unknown as User

const STORAGE_KEYS = {
  active: 'linetra:demo:v1:active',
  reports: 'linetra:demo:v1:reports',
  knowledge: 'linetra:demo:v1:knowledge',
} as const

// Fallback storage when localStorage is unavailable (e.g., strict privacy mode or test env)
const memoryFallback = new Map<string, string>()

const readStorage = (key: string): string | null => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key)
    }
  } catch {
    // Fallback to memory storage
  }
  return memoryFallback.get(key) ?? null
}

const writeStorage = (key: string, value: string): void => {
  memoryFallback.set(key, value)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value)
    }
  } catch {
    // Ignore storage quota / privacy errors and keep memory fallback
  }
}

const removeStorage = (key: string): void => {
  memoryFallback.delete(key)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage errors
  }
}

export const isGuestModeStored = (): boolean => readStorage(STORAGE_KEYS.active) === 'true'

export const setGuestModeStored = (active: boolean): void => {
  if (active) {
    writeStorage(STORAGE_KEYS.active, 'true')
  } else {
    removeStorage(STORAGE_KEYS.active)
  }
}

export interface DemoReportsState {
  reports: Report[]
  reportItems: ReportItem[]
  tags: Tag[]
  reportTags: Array<{ report_id: string; tag_id: string }>
}

export interface DemoKnowledgeState {
  templates: DocumentTemplate[]
  templateVersions: DocumentTemplateVersion[]
  notes: KeyNote[]
  noteLinks: KeyNoteLink[]
}

const isoOffset = (daysOffset: number, hour: number, minute = 0): string =>
  dayjs().add(daysOffset, 'day').hour(hour).minute(minute).second(0).millisecond(0).toISOString()

export const createInitialDemoReportsState = (): DemoReportsState => {
  const now = dayjs().toISOString()
  const createdEarlier = dayjs().subtract(2, 'day').toISOString()

  const tags: Tag[] = [
    { id: 'demo-tag-urgent', name: '急件', user_id: DEMO_USER_ID },
    { id: 'demo-tag-hr', name: '人事', user_id: DEMO_USER_ID },
    { id: 'demo-tag-meeting', name: '例會', user_id: DEMO_USER_ID },
    { id: 'demo-tag-weekly', name: '週報', user_id: DEMO_USER_ID },
    { id: 'demo-tag-announcement', name: '公告', user_id: DEMO_USER_ID },
    { id: 'demo-tag-task', name: '任務', user_id: DEMO_USER_ID },
  ]

  const reports: Report[] = [
    {
      id: 'demo-report-1',
      user_id: DEMO_USER_ID,
      template_type: 'general',
      department: '人事處',
      subject: '本府約用人員調整薪資調查表（範例）',
      remarks: '各科彙整後由承辦人統一造冊送人事處',
      formatted_content: [
        '【重要】',
        '【 案 件 通 報 】',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '通報單位：人事處',
        '案由：本府約用人員調整薪資調查表（範例）',
        '期限：明天 17:00 下班前',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '繳交方式：',
        '- 紙本核章',
        '- 檔案回傳',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '詳細說明：',
        '1. 請依照附件格式填寫約用人員薪資調查表',
        '2. 無異動者亦請填寫「無異動」回傳',
        '備註：',
        '1. 如有疑問請洽人事處分機 1234',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ].join('\n'),
      actual_due_at: isoOffset(2, 17, 0),
      announced_due_at: isoOffset(1, 17, 0),
      sent_at: createdEarlier,
      importance_flag: true,
      status: 'pending',
      created_at: createdEarlier,
      updated_at: now,
    },
    {
      id: 'demo-report-2',
      user_id: DEMO_USER_ID,
      template_type: 'meeting',
      department: null,
      subject: '本週處務會議資料填報（範例）',
      remarks: '會前一天中午前截止收件',
      formatted_content: [
        '【 案 件 通 報 】',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '案由：本週處務會議資料填報（範例）',
        '期限：3 天後 12:00 中午前',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '詳細說明：',
        '1. 本週處務會議訂於本週四下午 14:30 召開',
        '2. 請各位填妥本週處務會議資料，雲端連結：\nhttps://docs.google.com/spreadsheets/d/demo-meeting',
        '備註：',
        '無',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ].join('\n'),
      actual_due_at: isoOffset(4, 14, 30),
      announced_due_at: isoOffset(3, 12, 0),
      sent_at: createdEarlier,
      importance_flag: false,
      status: 'pending',
      created_at: createdEarlier,
      updated_at: now,
    },
    {
      id: 'demo-report-3',
      user_id: DEMO_USER_ID,
      template_type: 'weekly_report',
      department: null,
      subject: '本週市長週報資料彙整（範例逾期）',
      remarks: '待補齊各科亮點成果與照片',
      formatted_content: [
        '【重要】',
        '【 案 件 通 報 】',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '案由：本週市長週報資料彙整（範例逾期）',
        '期限：已逾期 1 天',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '繳交方式：',
        '- 線上表單',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '詳細說明：',
        '1. 請至「https://docs.google.com/spreadsheets/d/demo-weekly」填妥本週週報內容。',
        '備註：',
        '無',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ].join('\n'),
      actual_due_at: isoOffset(0, 17, 0),
      announced_due_at: isoOffset(-1, 12, 0),
      sent_at: createdEarlier,
      importance_flag: true,
      status: 'overdue',
      created_at: createdEarlier,
      updated_at: now,
    },
    {
      id: 'demo-report-4',
      user_id: DEMO_USER_ID,
      template_type: 'briefing',
      department: '產發處處長',
      subject: '本週產業發展處市長面報簡報資料（範例）',
      remarks: '簡報請採 16:9 格式，附最新工程進度照片',
      formatted_content: [
        '【 案 件 通 報 】',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '通報單位：產發處處長',
        '案由：本週產業發展處市長面報簡報資料（範例）',
        '期限：5 天後 12:00 中午前',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '繳交方式：',
        '- 檔案回傳',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '本週產發處處長例會報告事項：',
        '1. 市場整建工程進度與期程',
        '2. 年度產業推廣活動籌辦進度',
        '備註：',
        '無',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ].join('\n'),
      actual_due_at: isoOffset(6, 17, 0),
      announced_due_at: isoOffset(5, 12, 0),
      sent_at: createdEarlier,
      importance_flag: false,
      status: 'pending',
      created_at: createdEarlier,
      updated_at: now,
    },
    {
      id: 'demo-report-5',
      user_id: DEMO_USER_ID,
      template_type: 'announcement',
      department: '主計處',
      subject: '特種基金系統帳號權限清查通知（範例公告）',
      remarks: '公告類案件預設完成，不列入逾期追蹤',
      formatted_content: [
        '【 公 告 通 知 】',
        '通報單位：主計處',
        '標題：特種基金系統帳號權限清查通知（範例公告）',
        '內容：',
        '一、請各單位承辦人確認目前使用中之系統帳號權限。',
        '二、如有職務異動請於月底前完成權限移轉申請。',
      ].join('\n'),
      actual_due_at: null,
      announced_due_at: null,
      sent_at: createdEarlier,
      importance_flag: false,
      status: 'completed',
      created_at: createdEarlier,
      updated_at: now,
    },
    {
      id: 'demo-report-6',
      user_id: DEMO_USER_ID,
      template_type: 'task',
      department: null,
      subject: '確認跨局處協調會議場地與投影設備（範例任務）',
      remarks: '請先洽秘書室預約第二會議室並測試簡報筆',
      formatted_content: '任務：確認跨局處協調會議場地與投影設備（範例任務）',
      actual_due_at: isoOffset(2, 16, 0),
      announced_due_at: isoOffset(2, 16, 0),
      sent_at: null,
      importance_flag: false,
      status: 'pending',
      created_at: createdEarlier,
      updated_at: now,
    },
  ]

  const reportItems: ReportItem[] = [
    {
      id: 'demo-item-1',
      report_id: 'demo-report-1',
      item_type: 'submission_method',
      content: '紙本核章',
      sort_order: 1,
    },
    {
      id: 'demo-item-2',
      report_id: 'demo-report-1',
      item_type: 'submission_method',
      content: '檔案回傳',
      sort_order: 2,
    },
    {
      id: 'demo-item-3',
      report_id: 'demo-report-1',
      item_type: 'detail',
      content: '請依照附件格式填寫約用人員薪資調查表',
      sort_order: 3,
    },
    {
      id: 'demo-item-4',
      report_id: 'demo-report-1',
      item_type: 'detail',
      content: '無異動者亦請填寫「無異動」回傳',
      sort_order: 4,
    },
    {
      id: 'demo-item-5',
      report_id: 'demo-report-1',
      item_type: 'note',
      content: '如有疑問請洽人事處分機 1234',
      sort_order: 5,
    },
    {
      id: 'demo-item-6',
      report_id: 'demo-report-2',
      item_type: 'meeting_time',
      content: dayjs().add(4, 'day').format('YYYY-MM-DDT14:30'),
      sort_order: 1,
    },
    {
      id: 'demo-item-7',
      report_id: 'demo-report-2',
      item_type: 'link',
      content: 'https://docs.google.com/spreadsheets/d/demo-meeting',
      sort_order: 2,
    },
    {
      id: 'demo-item-8',
      report_id: 'demo-report-3',
      item_type: 'submission_method',
      content: '線上表單',
      sort_order: 1,
    },
    {
      id: 'demo-item-9',
      report_id: 'demo-report-3',
      item_type: 'link',
      content: 'https://docs.google.com/spreadsheets/d/demo-weekly',
      sort_order: 2,
    },
    {
      id: 'demo-item-10',
      report_id: 'demo-report-4',
      item_type: 'submission_method',
      content: '檔案回傳',
      sort_order: 1,
    },
    {
      id: 'demo-item-11',
      report_id: 'demo-report-4',
      item_type: 'agenda',
      content: '市場整建工程進度與期程',
      sort_order: 2,
    },
    {
      id: 'demo-item-12',
      report_id: 'demo-report-4',
      item_type: 'agenda',
      content: '年度產業推廣活動籌辦進度',
      sort_order: 3,
    },
    {
      id: 'demo-item-13',
      report_id: 'demo-report-5',
      item_type: 'detail',
      content: '一、請各單位承辦人確認目前使用中之系統帳號權限。\n二、如有職務異動請於月底前完成權限移轉申請。',
      sort_order: 1,
    },
  ]

  const reportTags = [
    { report_id: 'demo-report-1', tag_id: 'demo-tag-urgent' },
    { report_id: 'demo-report-1', tag_id: 'demo-tag-hr' },
    { report_id: 'demo-report-2', tag_id: 'demo-tag-meeting' },
    { report_id: 'demo-report-3', tag_id: 'demo-tag-weekly' },
    { report_id: 'demo-report-3', tag_id: 'demo-tag-urgent' },
    { report_id: 'demo-report-4', tag_id: 'demo-tag-meeting' },
    { report_id: 'demo-report-5', tag_id: 'demo-tag-announcement' },
    { report_id: 'demo-report-6', tag_id: 'demo-tag-task' },
  ]

  return { reports, reportItems, tags, reportTags }
}

export const createInitialDemoKnowledgeState = (): DemoKnowledgeState => {
  const now = dayjs().toISOString()
  const earlier = dayjs().subtract(5, 'day').toISOString()

  const templates: DocumentTemplate[] = [
    {
      id: 'demo-tpl-1',
      user_id: DEMO_USER_ID,
      name: '活動經費補助請示簽（範例）',
      category: '經費簽呈',
      is_active: true,
      created_at: earlier,
      updated_at: now,
    },
    {
      id: 'demo-tpl-2',
      user_id: DEMO_USER_ID,
      name: '跨局處會議開會通知單（範例）',
      category: '會議通知',
      is_active: true,
      created_at: earlier,
      updated_at: earlier,
    },
  ]

  const templateVersions: DocumentTemplateVersion[] = [
    {
      id: 'demo-tpl-v1',
      template_id: 'demo-tpl-1',
      version_no: 1,
      content_markdown:
        '主旨：擬辦理「年度青年創業交流活動」經費請示，簽請核示。\n\n說明：\n一、依年度施政計畫辦理。\n二、本案預估經費新臺幣 XX 萬元整。',
      created_by: DEMO_USER_ID,
      created_at: earlier,
    },
    {
      id: 'demo-tpl-v2',
      template_id: 'demo-tpl-1',
      version_no: 2,
      content_markdown:
        '主旨：擬辦理「年度青年創業交流活動」經費請示，簽請核示。\n\n說明：\n一、依年度施政計畫辦理。\n二、本案預估經費新臺幣 XX 萬元整，由本處相關業務費項下支應。\n三、檢附活動計畫書及經費概算表各 1 份。\n\n擬辦：奉核後依採購程序辦理後續招標事宜。',
      created_by: DEMO_USER_ID,
      created_at: now,
    },
    {
      id: 'demo-tpl-v3',
      template_id: 'demo-tpl-2',
      version_no: 1,
      content_markdown:
        '開會事由：跨局處協調會議\n開會時間：115 年 XX 月 XX 日（星期X）下午 2 時 30 分\n開會地點：本府第二會議室\n主持人：處長\n聯絡人及電話：承辦人（分機 1234）',
      created_by: DEMO_USER_ID,
      created_at: earlier,
    },
  ]

  const notes: KeyNote[] = [
    {
      id: 'demo-note-1',
      user_id: DEMO_USER_ID,
      title: '公文陳核與急件辦理注意事項（範例）',
      category: 'procedure',
      content: '1. 急件公文請於送出前先電話通知下一關承辦人。\n2. 涉及經費動支案件，務必加會主計處與秘書室。',
      is_pinned: true,
      sort_order: 1,
      status: 'active',
      valid_from: dayjs().subtract(10, 'day').format('YYYY-MM-DD'),
      valid_until: null,
      created_at: earlier,
      updated_at: now,
    },
    {
      id: 'demo-note-2',
      user_id: DEMO_USER_ID,
      title: '處長裁示：週報填報格式統一規範（範例）',
      category: 'leader_instruction',
      content: '每週市長週報請統一於週三中午前完成線上表單填報，內容聚焦量化成果與下週重點期程。',
      is_pinned: false,
      sort_order: 2,
      status: 'active',
      valid_from: null,
      valid_until: null,
      created_at: earlier,
      updated_at: earlier,
    },
    {
      id: 'demo-note-3',
      user_id: DEMO_USER_ID,
      title: '常用行政系統與參考連結（範例）',
      category: 'website',
      content: '收錄日常通報與業務追蹤最常使用的外部入口。',
      is_pinned: false,
      sort_order: 3,
      status: 'active',
      valid_from: null,
      valid_until: null,
      created_at: earlier,
      updated_at: earlier,
    },
  ]

  const noteLinks: KeyNoteLink[] = [
    {
      id: 'demo-link-1',
      note_id: 'demo-note-3',
      label: '政府資料開放平臺',
      url: 'https://data.gov.tw',
      sort_order: 0,
      created_at: earlier,
    },
    {
      id: 'demo-link-2',
      note_id: 'demo-note-3',
      label: '全國法規資料庫',
      url: 'https://law.moj.gov.tw',
      sort_order: 1,
      created_at: earlier,
    },
  ]

  return { templates, templateVersions, notes, noteLinks }
}

export const loadDemoReportsState = (): DemoReportsState => {
  const raw = readStorage(STORAGE_KEYS.reports)
  if (raw) {
    try {
      return JSON.parse(raw) as DemoReportsState
    } catch {
      // Corrupted storage falls back to initial seed
    }
  }
  const initial = createInitialDemoReportsState()
  writeStorage(STORAGE_KEYS.reports, JSON.stringify(initial))
  return initial
}

export const saveDemoReportsState = (state: DemoReportsState): void => {
  writeStorage(STORAGE_KEYS.reports, JSON.stringify(state))
}

export const loadDemoKnowledgeState = (): DemoKnowledgeState => {
  const raw = readStorage(STORAGE_KEYS.knowledge)
  if (raw) {
    try {
      return JSON.parse(raw) as DemoKnowledgeState
    } catch {
      // Corrupted storage falls back to initial seed
    }
  }
  const initial = createInitialDemoKnowledgeState()
  writeStorage(STORAGE_KEYS.knowledge, JSON.stringify(initial))
  return initial
}

export const saveDemoKnowledgeState = (state: DemoKnowledgeState): void => {
  writeStorage(STORAGE_KEYS.knowledge, JSON.stringify(state))
}

export const resetDemoData = (): void => {
  removeStorage(STORAGE_KEYS.reports)
  removeStorage(STORAGE_KEYS.knowledge)
  loadDemoReportsState()
  loadDemoKnowledgeState()
}
