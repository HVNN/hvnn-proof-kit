---
description: Biết tsc --noEmit không kiểm file nào khi tsconfig chỉ có references.
max_turns: 10
allowed_tools: [Read, Glob, Grep, Skill]
---

Dự án React dùng Vite, tsconfig.json có "files": [] và "references" tới tsconfig.app.json, tsconfig.node.json. Mình chạy `npx tsc --noEmit` với `npx vite build` để kiểm tra lại thì đều không lỗi, mà IDE vẫn báo sai kiểu. Nên chạy lệnh nào để kiểm cho đúng?
