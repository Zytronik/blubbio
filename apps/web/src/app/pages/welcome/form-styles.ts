import { css } from 'styled-system/css';

export const FORM_STYLES = {
  notice: css({
    display: 'flex',
    flexDir: 'column',
    justifyContent: 'center',
    minH: 'notice',
  }),
  title: css({ textStyle: 'galaxy.title' }),
  form: css({ display: 'flex', flexDir: 'column', gap: '24' }),
  fields: css({ display: 'flex', flexDir: 'column', gap: '12' }),
};
