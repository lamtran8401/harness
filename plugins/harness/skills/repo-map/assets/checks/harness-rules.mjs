// They need `@typescript-eslint/utils`, and the first two need `parserOptions.projectService: true`, because they read the types.
import { ESLintUtils } from '@typescript-eslint/utils'

const HTTP_DECORATOR = /^(Get|Post|Put|Patch|Delete)$/
const { getParserServices } = ESLintUtils

const typeOf = (context, node) => getParserServices(context).getTypeAtLocation(node)

// the type itself, the members of a union, and what sits in a generic such as Partial<OrderDto> or Order[]
const partsOf = (type) => [type, ...[...(type.types ?? []), ...(type.aliasTypeArguments ?? []), ...(type.typeArguments ?? [])].filter((part) => part !== type).flatMap((part) => [part, ...(part.types ?? []), ...(part.typeArguments ?? [])])]

const isDto = (type) => partsOf(type).some((part) => /Dto$/.test(part.symbol?.name ?? ''))
const hasEntityDecorator = (declaration) => (declaration.modifiers ?? []).some((modifier) => modifier.expression?.expression?.escapedText === 'Entity')
const isEntity = (type) => partsOf(type).some((part) => part.symbol?.declarations?.some(hasEntityDecorator))

const noSpreadOfRequest = {
  meta: { type: 'problem', schema: [], messages: { spread: 'Copy the fields that a user can edit one by one, because a spread also copies a field that the user must not set.' } },
  create: (context) => ({
    'ObjectExpression > SpreadElement': (node) => {
      if (isDto(typeOf(context, node.argument))) context.report({ node, messageId: 'spread' })
    },
    'CallExpression[callee.object.name="Object"][callee.property.name="assign"]': (node) => {
      if (node.arguments.slice(1).some((argument) => isDto(typeOf(context, argument)))) context.report({ node, messageId: 'spread' })
    },
  }),
}

const noEntityInAnswer = {
  meta: { type: 'problem', schema: [], messages: { entity: 'Return a response type with only the fields that this caller can see, never the entity.' } },
  create: (context) => ({
    MethodDefinition: (node) => {
      if (!(node.decorators ?? []).some((decorator) => HTTP_DECORATOR.test(decorator.expression.callee?.name ?? ''))) return
      const services = getParserServices(context)
      const checker = services.program.getTypeChecker()
      const returned = services.getTypeAtLocation(node.value).getCallSignatures()[0]?.getReturnType()
      if (!returned) return
      const answer = checker.getAwaitedType(returned) ?? returned
      const fields = answer.getProperties().map((property) => checker.getTypeOfSymbol(property))
      if ([answer, ...fields].some(isEntity)) context.report({ node: node.key, messageId: 'entity' })
    },
  }),
}

const shortComment = {
  meta: { type: 'suggestion', schema: [], messages: { long: 'Cut the comment to two lines or fewer: what the code does, and why.' } },
  create: (context) => ({
    Program: () => {
      const { sourceCode } = context
      const standsAlone = ({ loc }) => sourceCode.lines[loc.start.line - 1].slice(0, loc.start.column).trim() === ''
      let firstLine
      let previous
      for (const comment of sourceCode.getAllComments().filter(standsAlone)) {
        const continues = comment.type === 'Line' && previous?.type === 'Line' && previous.loc.end.line === comment.loc.start.line - 1
        if (!continues) firstLine = comment.loc.start.line
        const isLongBlock = comment.type === 'Block' && comment.loc.end.line - comment.loc.start.line > 3
        if ((comment.type === 'Line' && comment.loc.end.line - firstLine === 2) || isLongBlock) context.report({ loc: comment.loc, messageId: 'long' })
        previous = comment
      }
    },
  }),
}

export default { rules: { 'no-spread-of-request': noSpreadOfRequest, 'no-entity-in-answer': noEntityInAnswer, 'short-comment': shortComment } }
