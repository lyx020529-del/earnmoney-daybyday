// localStorage 持久化 —— key 固定,带容错
import type { UserProfile } from './types'

const STORAGE_KEY = 'wealth-compass-profile'

/** 读取本地用户画像;失败或不存在时返回 null。 */
export function loadProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as UserProfile
  } catch {
    return null
  }
}

/** 写入用户画像;失败静默吞掉,避免打断对话流程。 */
export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // 容错:存储不可用(隐私模式/配额)时不影响主流程
  }
}

/** 清空本地用户画像;失败静默。 */
export function clearProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 容错
  }
}
