export const afterDormViews = ['corridor', 'hallway', 'kitchen', 'campusBar', 'recordingStudio'] as const
export type AfterDormView = typeof afterDormViews[number]
