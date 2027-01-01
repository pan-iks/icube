import * as React from 'react'
import * as jsxRuntime from 'react/jsx-runtime'
import * as Fiber from '@react-three/fiber'
import * as THREE from 'three'
import * as api from './modules/api'

export * from './vanilla'

/** Libraries of this bundle, for the script-tag builds of modules. Not a public API. */
export const shared = { React, jsxRuntime, Fiber, THREE, api }
