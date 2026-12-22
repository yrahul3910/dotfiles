vim.pack.add({{ src = 'https://github.com/unblevable/quick-scope' }})

-- quick-scope redraws on FocusLost. In Rex 1.0.1, output written right after focus-out during a tab switch leaves
-- the old frame on screen. The highlights then stay visible while nvim is unfocused, which is harmless.
vim.api.nvim_clear_autocmds({ group = 'quick_scope', event = 'FocusLost' })

