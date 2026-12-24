import { getSmartClassroomFrame } from '../../../models/SmartClassroomModel';

export type SmartClassroomDemoState = 'idle' | 'warning' | 'ventilation';

// Representative points from the existing classroom case-study simulation:
// idle: 24.0 °C, warning: 32.0 °C (buzzer active), ventilation: 35.4 °C (buzzer + fan motor active).
export const SMART_CLASSROOM_DEMO_FRAMES = {
  idle: getSmartClassroomFrame(0.3, 0, true),
  warning: getSmartClassroomFrame(0.6, 0, true),
  ventilation: getSmartClassroomFrame(0.82, 0, true),
};

export const SMART_CLASSROOM_NEXT_STATE: Record<SmartClassroomDemoState, SmartClassroomDemoState> = {
  idle: 'warning',
  warning: 'ventilation',
  ventilation: 'idle',
};

export const CLASSROOM_ALERT_COLOR = '#FF906E';
export const CLASSROOM_MOTOR_COLOR = '#FBBF63';
