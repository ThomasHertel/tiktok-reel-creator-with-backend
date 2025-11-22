/* eslint-env node */
require('@rushstack/eslint-patch/modern-module-resolution')

module.exports = {
  root: true,
  'extends': [
    'plugin:vue/vue3-essential',
    'eslint:recommended',
    '@vue/eslint-config-typescript',
    '@vue/eslint-config-prettier/skip-formatting'
  ],
  parserOptions: {
    ecmaVersion: 'latest'
  },
  rules: {
    // Clean Code Rules
    'max-len': ['error', { 
      code: 120, 
      ignoreUrls: true, 
      ignoreStrings: true,
      ignoreTemplateLiterals: true 
    }],
    'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
    'complexity': ['error', 10],
    'max-depth': ['error', 4],
    'max-params': ['error', 4],
    
    // SOLID Principles Support
    'prefer-const': 'error',
    'no-var': 'error',
    'no-unused-vars': 'error',
    'no-magic-numbers': ['error', { 
      ignore: [0, 1, -1],
      ignoreArrayIndexes: true,
      enforceConst: true
    }],
    
    // Vue.js 3 Best Practices
    'vue/multi-word-component-names': 'error',
    'vue/component-definition-name-casing': ['error', 'PascalCase'],
    'vue/component-name-in-template-casing': ['error', 'PascalCase'],
    'vue/prop-name-casing': ['error', 'camelCase'],
    'vue/custom-event-name-casing': ['error', 'camelCase'],
    'vue/v-bind-style': ['error', 'shorthand'],
    'vue/v-on-style': ['error', 'shorthand'],
    'vue/v-slot-style': ['error', 'shorthand'],
    'vue/prefer-true-attribute-shorthand': 'error',
    'vue/no-unused-vars': 'error',
    'vue/no-unused-components': 'error',
    'vue/no-v-html': 'error',
    'vue/no-mutating-props': 'error',
    'vue/require-v-for-key': 'error',
    'vue/require-prop-types': 'error',
    'vue/require-default-prop': 'error',
    'vue/no-template-shadow': 'error',
    'vue/one-component-per-file': 'error',
    'vue/component-tags-order': ['error', {
      order: ['template', 'script', 'style']
    }],
    'vue/block-tag-newline': ['error', {
      singleline: 'always',
      multiline: 'always'
    }],
    
    // TypeScript Rules
    '@typescript-eslint/no-unused-vars': ['error', { 
      argsIgnorePattern: '^_',
      varsIgnorePattern: '^_'
    }],
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/prefer-readonly': 'error',
    '@typescript-eslint/prefer-nullish-coalescing': 'error',
    '@typescript-eslint/prefer-optional-chain': 'error',
    
    // General Code Quality
    'no-console': 'warn',
    'no-debugger': 'warn',
    'prefer-template': 'error',
    'object-shorthand': 'error',
    'prefer-destructuring': ['error', {
      array: false,
      object: true
    }],
    'arrow-body-style': ['error', 'as-needed'],
    'prefer-arrow-callback': 'error',
    'no-duplicate-imports': 'error',
    'sort-imports': ['error', {
      ignoreCase: false,
      ignoreDeclarationSort: true,
      ignoreMemberSort: false,
      memberSyntaxSortOrder: ['none', 'all', 'multiple', 'single'],
      allowSeparatedGroups: false
    }],
    
    // Error Prevention
    'no-undef': 'error',
    'no-undefined': 'error',
    'no-shadow': 'error',
    'no-shadow-restricted-names': 'error',
    'no-use-before-define': ['error', { functions: false, classes: true, variables: true }],
    'no-unused-expressions': 'error',
    'no-unreachable': 'error',
    'no-fallthrough': 'error',
    'default-case': 'error',
    'consistent-return': 'error',
    
    // Style Consistency
    'camelcase': ['error', { properties: 'never', ignoreDestructuring: false }],
    'new-cap': ['error', { newIsCap: true, capIsNew: false }],
    'no-nested-ternary': 'error',
    'no-unneeded-ternary': 'error',
    'operator-assignment': ['error', 'always'],
    
    // Performance
    'no-loop-func': 'error',
    'no-inner-declarations': 'error'
  },
  overrides: [
    {
      files: ['*.vue'],
      rules: {
        // Vue-specific rule adjustments
        '@typescript-eslint/no-unused-vars': 'off',
        'vue/no-unused-vars': 'error'
      }
    },
    {
      files: ['*.config.ts', '*.config.js'],
      rules: {
        // Config files can have different rules
        'no-magic-numbers': 'off'
      }
    }
  ]
}
