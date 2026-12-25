// They need `@typescript-eslint/utils`, and all but `short-comment` need `parserOptions.projectService: true`, because they read the types.
import { ESLintUtils } from '@typescript-eslint/utils'
import ts from 'typescript'

const HTTP_DECORATOR = /^(Get|Post|Put|Patch|Delete)$/
const { getParserServices } = ESLintUtils

const typeOf = (context, node) => getParserServices(context).getTypeAtLocation(node)

// the type itself, the members of a union, and what sits in a generic such as Partial<OrderDto> or Order[]
const partsOf = (type) => [type, ...[...(type.types ?? []), ...(type.aliasTypeArguments ?? []), ...(type.typeArguments ?? [])].filter((part) => part !== type).flatMap((part) => [part, ...(part.types ?? []), ...(part.typeArguments ?? [])])]

const isDto = (type) => partsOf(type).some((part) => /Dto$/.test(part.symbol?.name ?? ''))
const hasEntityDecorator = (declaration) => (declaration.modifiers ?? []).some((modifier) => modifier.expression?.expression?.escapedText === 'Entity')
const isEntity = (type) => partsOf(type).some((part) => part.symbol?.declarations?.some(hasEntityDecorator))

// a model is a class of the repo with a method, its own or inherited; a DTO, and a class with fields only, is plain data
const isInRepo = (declaration) => !declaration.getSourceFile().fileName.includes('/node_modules/')
const hasMethod = (type) => type.getProperties().some((property) => property.declarations?.some((declaration) => ts.isMethodDeclaration(declaration) && isInRepo(declaration)))
const isRepoClass = (declaration) => ts.isClassLike(declaration) && !/Dto$/.test(declaration.name?.text ?? '') && isInRepo(declaration)
const modelClassOf = (type) => [type, ...(type.types ?? [])].filter(hasMethod).flatMap((part) => part.symbol?.declarations ?? []).find(isRepoClass)

const noWriteFromOutside = {
  meta: { type: 'problem', schema: [], messages: {
    write: 'Only a method of {{model}} changes its fields, because the rule about them is there. Call or add that method.',
    copy: 'A copy of {{model}} with a spread loses its methods and goes around its rules. Call a method that changes it.',
  } },
  create: (context) => {
    const services = getParserServices(context)
    const report = (node, owner, messageId) => {
      const model = modelClassOf(typeOf(context, owner))
      const isInside = model && ts.findAncestor(services.esTreeNodeToTSNodeMap.get(node), (parent) => parent === model)
      if (model && !isInside) context.report({ node, messageId, data: { model: model.name?.text ?? 'the model' } })
    }
    return {
      'AssignmentExpression > MemberExpression.left': (node) => report(node, node.object, 'write'),
      'UpdateExpression > MemberExpression.argument': (node) => report(node, node.object, 'write'),
      'UnaryExpression[operator="delete"] > MemberExpression.argument': (node) => report(node, node.object, 'write'),
      'CallExpression[callee.object.name="Object"][callee.property.name="assign"] > .arguments:first-child': (node) => node.type !== 'NewExpression' && report(node, node, 'write'),
      'ObjectExpression > SpreadElement': (node) => report(node, node.argument, 'copy'),
    }
  },
}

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
        const isLongBlock = comment.type === 'Block' && comment.value.split('\n').filter((line) => /[^\s*]/.test(line)).length > 2
        if ((comment.type === 'Line' && comment.loc.end.line - firstLine === 2) || isLongBlock) context.report({ loc: comment.loc, messageId: 'long' })
        previous = comment
      }
    },
  }),
}

export default { rules: { 'no-write-from-outside': noWriteFromOutside, 'no-spread-of-request': noSpreadOfRequest, 'no-entity-in-answer': noEntityInAnswer, 'short-comment': shortComment } }
