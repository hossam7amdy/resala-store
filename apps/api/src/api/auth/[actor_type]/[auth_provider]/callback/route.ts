import {
  AuthenticationInput,
  ConfigModule,
  IAuthModuleService,
} from '@medusajs/framework/types'
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from '@medusajs/framework/utils'
import { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { generateJwtTokenForAuthIdentity } from '@medusajs/medusa/api/auth/utils/generate-jwt-token'
import { createCustomerAccountWorkflow } from '@medusajs/medusa/core-flows'
import { container } from '@medusajs/framework'

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const { actor_type, auth_provider } = req.params

  const config: ConfigModule = req.scope.resolve(
    ContainerRegistrationKeys.CONFIG_MODULE
  )
  const service: IAuthModuleService = req.scope.resolve(Modules.AUTH)

  const authData = {
    url: req.url,
    headers: req.headers,
    query: req.query,
    body: req.body,
    protocol: req.protocol,
  } as AuthenticationInput

  const { success, error, authIdentity } = await service.validateCallback(
    auth_provider,
    authData
  )

  if (success && authIdentity) {
    const { http } = config.projectConfig

    const providerIdentity = authIdentity.provider_identities?.find(
      (pi) => pi.provider === auth_provider
    )

    if (!authIdentity.app_metadata && providerIdentity) {
      const { result: customer } = await createCustomerAccountWorkflow(
        container
      ).run({
        input: {
          authIdentityId: authIdentity.id,
          customerData: {
            first_name: providerIdentity.user_metadata?.given_name as string,
            last_name: providerIdentity.user_metadata?.family_name as string,
            email: providerIdentity.user_metadata?.email as string,
            metadata: { provider: auth_provider },
          },
        },
      })

      authIdentity.app_metadata = {
        [`${actor_type}_id`]: customer.id,
      }
    }

    if (!http.jwtSecret) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        'JWT secret is not configured'
      )
    }

    const token = generateJwtTokenForAuthIdentity(
      { authIdentity, actorType: actor_type },
      {
        secret: http.jwtSecret,
        expiresIn: http.jwtExpiresIn,
        options: http.jwtOptions,
      }
    )

    return res.json({ token })
  }

  throw new MedusaError(
    MedusaError.Types.UNAUTHORIZED,
    error || 'Authentication failed'
  )
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  await GET(req, res)
}
