<?php

namespace CaskStack\Fjord\Tests;

use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\TestCase;

final class AttachmentFieldsTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class];
    }

    public function test_file_input_preserves_multipart_and_livewire_attributes_without_prefilling_a_path(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::file-upload id="files" label="Attachments" material="solid" name="attachments[]" multiple
                type="text" value="previous.pdf" accept=".pdf" wire:model="attachments" required
                aria-describedby="terms" description="PDF only" error="Select a smaller file." />
            BLADE);
        foreach (['for="files">Attachments', 'type="file"', 'data-fjord-material="solid"', 'name="attachments[]"', 'multiple', 'required',
            'accept=".pdf"', 'wire:model="attachments"', 'aria-invalid="true"', 'class="fj-input"',
            'aria-describedby="terms files-description files-error"', 'role="alert">Select a smaller file.'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
        $this->assertStringNotContainsString('previous.pdf', $html);
        $this->assertStringNotContainsString('type="text"', $html);
    }

    public function test_autocomplete_links_its_datalist_and_escapes_suggestions(): void
    {
        $options = [
            ['value' => 'a"b', 'label' => '<Club>'],
            ['value' => 'old', 'label' => 'Former', 'disabled' => true],
        ];
        $html = Blade::render(<<<'BLADE'
            <x-fjord::autocomplete id="sender" label="Sender" name="sender" list="other" :options="$options"
                value="Club" wire:model.live="sender" description="Choose a sender." />
            BLADE, compact('options'));
        foreach (['for="sender">Sender', 'name="sender"', 'list="sender-options"',
            '<datalist id="sender-options">', 'value="a&quot;b"', '&lt;Club&gt;', 'value="old" disabled',
            'value="Club"', 'wire:model.live="sender"', 'aria-describedby="sender-description"'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
        $this->assertStringNotContainsString('list="other"', $html);
    }

    public function test_multi_select_preserves_numeric_choices_and_handles_empty_options_and_field_feedback(): void
    {
        $options = [
            ['value' => 0, 'label' => 'First'],
            ['value' => 1, 'label' => 'Second'],
            ['value' => '02', 'label' => '<Third>', 'disabled' => true],
        ];
        $selected = ['0', 1, 2, ['02']];
        $html = Blade::render(<<<'BLADE'
            <x-fjord::multi-select id="groups" label="Groups" name="groups[]" :options="$options"
                :selected="$selected" class="compact" aria-describedby="help" description="Pick groups."
                error="Check the list." wire:model="groups" size="4" />
            <x-fjord::multi-select id="empty" label="None" :options="[]" disabled />
            BLADE, compact('options', 'selected'));
        foreach (['for="groups">Groups', '<select id="groups" multiple', 'class="fj-input compact"',
            'name="groups[]"', 'size="4"', 'aria-describedby="help groups-description groups-error"',
            'aria-invalid="true"', 'role="alert">Check the list.', 'wire:model="groups"',
            'value="02" disabled', '&lt;Third&gt;', '<select id="empty" multiple'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
        $this->assertSame(2, substr_count($html, 'selected'));
        $this->assertSame(3, substr_count($html, '<option '));
    }
}
