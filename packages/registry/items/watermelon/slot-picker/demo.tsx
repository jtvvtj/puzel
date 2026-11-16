import { SlotPicker } from '@reg/watermelon/slot-picker/slot-picker';

export default function Demo() {
  return (
    <SlotPicker
      days={[
        { id: 'lun', label: 'Lun', enabled: true, slots: [{ id: 'l1', from: '09:00', to: '13:00' }, { id: 'l2', from: '15:00', to: '18:00' }] },
        { id: 'mar', label: 'Mar', enabled: true, slots: [{ id: 'm1', from: '09:00', to: '17:00' }] },
        { id: 'mie', label: 'Mié', enabled: false, slots: [] },
        { id: 'jue', label: 'Jue', enabled: true, slots: [{ id: 'j1', from: '10:00', to: '14:00' }] },
        { id: 'vie', label: 'Vie', enabled: true, slots: [{ id: 'v1', from: '09:00', to: '12:00' }] },
      ]}
    />
  );
}
