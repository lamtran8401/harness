// Patterns for the ESLint rule `no-restricted-syntax`. Take the names that the owner picked.
const LOG_CALL = 'CallExpression:matches([callee.object.name=/^(console|logger)$/],[callee.object.property.name="logger"])'

const SECRET_NAME = '/(token|password|secret|body|dto)$/i'

export const patterns = {
  dtoIsClass: {
    selector: ':matches(TSInterfaceDeclaration, TSTypeAliasDeclaration)[id.name=/Dto$/]',
    message: 'Write the DTO as a class, because class-validator reads it at run time.',
  },
  noTypeImportOfDto: {
    selector: ':matches(ImportDeclaration[importKind="type"] > ImportSpecifier, ImportSpecifier[importKind="type"])[imported.name=/(Dto|Entity)$/]',
    message: 'Import it without `type`, because Nest reads a DTO and an entity at run time.',
  },
  requestIsDto: {
    selector: ':matches(Identifier, ObjectPattern):has(> Decorator[expression.callee.name=/^(Payload|Body)$/][expression.arguments.length=0]):not([typeAnnotation.typeAnnotation.typeName.name=/Dto$/])',
    message: 'Take the request or the message as a DTO class, so that each field is validated.',
  },
  sqlParameters: {
    selector: 'CallExpression[callee.property.name=/^(query|where|andWhere|orWhere|\\$queryRawUnsafe)$/] > :matches(TemplateLiteral[expressions.length>0], BinaryExpression[operator="+"])',
    message: 'Pass each value to SQL as a parameter.',
  },
  noCatchThatOnlyLogs: {
    selector: `CatchClause > BlockStatement[body.length=1] > ExpressionStatement > ${LOG_CALL}`,
    message: 'Remove this catch or throw again, because the caller sees a success now.',
  },
  noSecretInLog: {
    selector: `:matches(${LOG_CALL} > Identifier[name=${SECRET_NAME}], ${LOG_CALL} > MemberExpression[property.name=${SECRET_NAME}])`,
    message: 'Log an id in place of a token, a password or a request body.',
  },
}

// one entry for each word that the glossary rejects; it matches a part of a name too, so `client` also finds `httpClient`
export const useTerm = (term, rejected) => ({
  selector: `Identifier[name=/${rejected.join('|')}/i]`,
  message: `The glossary says ${term}.`,
})

// only for files `**/*.guard.ts`
export const deniesOnFailure = {
  selector: 'CatchClause ReturnStatement > Literal[value=true]',
  message: 'Deny when the access check fails.',
}

// only in CI, because an accepted frame holds these until the build is finished
export const unfinished = [
  { selector: 'ThrowStatement > NewExpression[arguments.0.value="not written yet"]', message: 'Write this function.' },
  { selector: 'CallExpression[callee.property.name=/^(todo|skip|only)$/][callee.object.name=/^(it|test|describe)$/]', message: 'Turn this scenario into a test that runs.' },
]
