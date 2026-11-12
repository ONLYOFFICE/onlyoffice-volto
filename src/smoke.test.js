/**
 * Copyright (c) Ascensio System SIA 2026
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// Smoke tests for the parts that do not need a running Volto/Plone:
// the format table (drives which buttons appear), the REST requests sent
// to the onlyoffice.plone backend, and the reducers.

import {
  convertFile,
  createFile,
  getConfig,
  getForms,
  getPermissions,
  saveSettings,
} from './actions';
import {
  getConvertOptionsForFormat,
  getDefaultNameByType,
  getFormatsWithConvertOptions,
  getSupportedFormats,
} from './helpers';
import reducers from './reducers';

describe('format table', () => {
  it('route pattern for the Open button covers office formats and PDF', () => {
    const pattern = getSupportedFormats();
    expect(pattern.startsWith('*(')).toBe(true);
    ['docx', 'xlsx', 'pptx', 'pdf', 'odt'].forEach((ext) => {
      expect(pattern.split(/[(|)]/)).toContain(ext);
    });
  });

  it('route pattern for the Convert button and target formats', () => {
    expect(getFormatsWithConvertOptions().split(/[(|)]/)).toContain('docx');
    expect(getConvertOptionsForFormat('docx')).toContain('pdf');
    expect(getConvertOptionsForFormat('no-such-format')).toEqual([]);
  });

  it('names for the Create menu', () => {
    expect(getDefaultNameByType('word')).toBe('Document');
    expect(getDefaultNameByType('cell')).toBe('Spreadsheet');
    expect(getDefaultNameByType('slide')).toBe('Presentation');
    expect(getDefaultNameByType('form')).toBe('PDF form');
  });
});

describe('backend REST contract (onlyoffice.plone/restapi)', () => {
  it('editor config: mode is passed as a path suffix', () => {
    const action = getConfig('/folder/file.docx-onlyoffice-edit');
    expect(action.request).toEqual({
      op: 'get',
      path: '/@onlyoffice-volto-get-config/folder/file.docx-onlyoffice-edit',
    });
  });

  it('permissions', () => {
    expect(getPermissions('/folder/file.docx').request.path).toBe(
      '/@onlyoffice-volto-get-permissions/folder/file.docx',
    );
  });

  it('create file', () => {
    expect(createFile('word', 'uid-1').request).toEqual({
      data: { documentType: 'word', folderUID: 'uid-1' },
      op: 'post',
      path: '/@onlyoffice-volto-create-file',
    });
  });

  it('convert (Download as)', () => {
    expect(convertFile('/folder/file.docx', 'pdf').request).toEqual({
      data: { path: '/folder/file.docx', targetType: 'pdf' },
      op: 'post',
      path: '/@onlyoffice-volto-convert-file',
    });
  });

  it('settings', () => {
    expect(getForms().request.path).toBe('/@registry?q=onlyoffice.plone');
    const { data, path } = saveSettings(
      'https://docs/',
      false,
      'secret',
      'http://plone/',
      '',
    ).request;
    expect(path).toBe('/@onlyoffice-volto-settings-save');
    expect(data).toEqual({
      demoEnabled: false,
      docInnerUrl: '',
      docUrl: 'https://docs/',
      docUrlPublicValidation: true,
      jwtSecret: 'secret',
      ploneUrl: 'http://plone/',
    });
  });
});

describe('reducers', () => {
  const cases = [
    ['onlyofficeConfig', 'ONLYOFFICE_VOLTO_CONFIG_GET', 'nutsnames'],
    ['onlyofficeConvert', 'ONLYOFFICE_VOLTO_FILES_CONVERT', 'nutsnames'],
    ['onlyofficeCreate', 'ONLYOFFICE_VOLTO_FILES_CREATE', 'nutsnames'],
    [
      'onlyofficePermissions',
      'ONLYOFFICE_VOLTO_PERMISSIONS_GET',
      'permissions',
    ],
    ['onlyofficeForms', 'ONLYOFFICE_VOLTO_SETTINGS_FORMS', 'nutsnames'],
    ['onlyofficeSave', 'ONLYOFFICE_VOLTO_SETTINGS_SAVE', 'nutsnames'],
  ];

  it.each(cases)('%s: pending -> success -> reset', (name, type, field) => {
    const reducer = reducers[name];
    const initial = reducer(undefined, {});
    const pending = reducer(initial, { type: `${type}_PENDING` });
    expect(pending.loading).toBe(true);
    const success = reducer(pending, {
      type: `${type}_SUCCESS`,
      result: { ok: 1 },
    });
    expect(success).toMatchObject({ loaded: true, loading: false });
    expect(success[field]).toEqual({ ok: 1 });
    expect(reducer(success, { type: `${type}_RESET` })).toEqual(initial);
  });

  it.each(cases)('%s: fail keeps the error', (name, type) => {
    const state = reducers[name](undefined, {
      type: `${type}_FAIL`,
      error: 'boom',
    });
    expect(state).toMatchObject({ error: 'boom', loaded: false });
  });
});
