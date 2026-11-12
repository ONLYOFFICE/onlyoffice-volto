#!/usr/bin/env bash
#
# (c) Copyright Ascensio System SIA 2026
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
#
# Runs src/**/*.test.js with a throw-away jest install, without a Volto project.
# Covers pure modules only (helpers, actions, reducers). Usage: bash scripts/test-standalone.sh
set -e
cd "$(dirname "$0")/.."
REPO=$(pwd -W 2>/dev/null || pwd)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; cd "$T" && npm init -y >/dev/null
npm i -D jest@29 babel-jest@29 @babel/core@7 @babel/preset-env@7 >/dev/null
cat > jest.config.js <<EOF
module.exports = {
  rootDir: '$REPO/src',
  transform: {
    '\\.jsx?\$': ['babel-jest', { configFile: false, babelrc: false,
      presets: [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }]] }],
  },
};
EOF
npx jest "$@"
