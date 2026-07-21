import { type PatientCreate as MetriportPatientCreate } from '@metriport/api-sdk'
import { type Action } from '@awell-health/extensions-core'
import { Category } from '@awell-health/extensions-core'
import { type settings } from '../../settings'
import { createMetriportApi } from '../../client'
import { handleErrorMessage } from '../../shared/errorHandler'
import { enrollRealTimeMonitoringFields } from './fields'
import { stringId } from '../../validation/generic.zod'
import { enrollRealTimeMonitoringSchema } from './validation'
import { patientIdDataPoint } from './dataPoints'
import { convertToMetriportPatient } from './create'

export const enrollRealTimeMonitoring: Action<
  typeof enrollRealTimeMonitoringFields,
  typeof settings,
  keyof typeof patientIdDataPoint
> = {
  key: 'enrollRealTimeMonitoring',
  category: Category.EHR_INTEGRATIONS,
  title: 'Enroll Real-time Monitoring',
  description:
    'Creates a Patient in Metriport and enrolls them in real-time (ADT) monitoring for the specified Facility.',
  fields: enrollRealTimeMonitoringFields,
  previewable: true,
  dataPoints: patientIdDataPoint,
  onActivityCreated: async (payload, onComplete, onError): Promise<void> => {
    try {
      const { adtSubscription, ...patient } =
        enrollRealTimeMonitoringSchema.parse(payload.fields)

      const facilityId = stringId.parse(payload.fields.facilityId)

      const patientMetriport: MetriportPatientCreate = {
        ...convertToMetriportPatient(patient),
        settings: {
          subscriptions: {
            adt: [adtSubscription],
          },
        },
      }

      const api = createMetriportApi(payload.settings)

      const { id } = await api.createPatient(patientMetriport, facilityId)

      await onComplete({
        data_points: {
          patientId: String(id),
        },
      })
    } catch (err) {
      await handleErrorMessage(err, onError)
    }
  },
}
